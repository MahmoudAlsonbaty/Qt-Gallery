// Qt Gallery "real QML runner".
//
// A tiny Qt Quick host that renders QML source handed to it at runtime.
// Built for Qt for WebAssembly (single-threaded), it exposes to JavaScript:
//
//   instance.setQml(sourceText)   replace the root component with this QML
//   instance.setStyle(name)       Basic | Material | Universal | Fusion
//   instance.currentStyle()       the style in use
//
// and calls these optional hooks on window.qmlRunner when they exist:
//
//   onLog(level, message)   level: "log" | "info" | "warning" | "error" | "fatal"
//   onStatus(status, detail) status: "ready" | "loaded" | "error"
//
// How styles work: Qt fixes the Controls style for the whole process the first
// time anything imports QtQuick.Controls (a new QQmlEngine does not reset it).
// So the style given at startup (--style, default Basic) becomes the global
// QQuickStyle, and setStyle() switches styles at runtime by rewriting the
// snippet's `import QtQuick.Controls` line to the style's own module, e.g.
// `import QtQuick.Controls.Material`. Each style module provides every control.
// For things that read the global style (QtQuick.Dialogs' built-in dialogs),
// restart the runner with --style instead.
//
// Command line (on WebAssembly pass it as qtLoad's `arguments`):
//   qmlrunner [--style <name>] [file.qml]     (file.qml: desktop builds only)

#include <QFile>
#include <QGuiApplication>
#include <QMetaObject>
#include <QPointer>
#include <QQmlComponent>
#include <QQmlEngine>
#include <QQmlError>
#include <QQuickItem>
#include <QQuickStyle>
#include <QQuickWindow>
#include <QRegularExpression>
#include <QStringList>

#include <cstdio>
#include <cstdlib>
#include <string>

#ifdef __EMSCRIPTEN__
#include <emscripten.h>
#include <emscripten/bind.h>

EM_JS_DEPS(qmlrunner_js_deps, "$UTF8ToString");

EM_JS(void, qmlrunner_js_on_log, (const char *level, const char *message), {
    var r = (typeof window !== 'undefined') ? window.qmlRunner : undefined;
    if (r && typeof r.onLog === 'function') {
        try { r.onLog(UTF8ToString(level), UTF8ToString(message)); }
        catch (e) { console.error(e); }
    }
});

EM_JS(void, qmlrunner_js_on_status, (const char *status, const char *detail), {
    var r = (typeof window !== 'undefined') ? window.qmlRunner : undefined;
    if (r && typeof r.onStatus === 'function') {
        try { r.onStatus(UTF8ToString(status), UTF8ToString(detail)); }
        catch (e) { console.error(e); }
    }
});
#endif

namespace {

const QStringList kStyles = { QStringLiteral("Basic"), QStringLiteral("Material"),
                              QStringLiteral("Universal"), QStringLiteral("Fusion") };

// The URL snippets are compiled under. It shows up in error messages
// ("Snippet.qml:3:5: ...") and is the base for relative URLs inside a snippet.
const QUrl kSnippetUrl(QStringLiteral("qrc:/snippet/Snippet.qml"));

void emitLog(const char *level, const QString &message)
{
#ifdef __EMSCRIPTEN__
    qmlrunner_js_on_log(level, message.toUtf8().constData());
#else
    std::fprintf(stderr, "[%s] %s\n", level, qPrintable(message));
#endif
}

void emitStatus(const char *status, const QString &detail = QString())
{
#ifdef __EMSCRIPTEN__
    qmlrunner_js_on_status(status, detail.toUtf8().constData());
#else
    std::fprintf(stderr, "[status] %s %s\n", status, qPrintable(detail));
#endif
}

QtMessageHandler g_previousHandler = nullptr;

// console.log/info/warn/error in QML, and QML engine warnings (binding errors,
// type errors, ...) all arrive here as Qt log messages.
void messageHandler(QtMsgType type, const QMessageLogContext &context, const QString &message)
{
    const char *level = "log";
    switch (type) {
    case QtDebugMsg:    level = "log"; break;
    case QtInfoMsg:     level = "info"; break;
    case QtWarningMsg:  level = "warning"; break;
    case QtCriticalMsg: level = "error"; break;
    case QtFatalMsg:    level = "fatal"; break;
    }
#ifdef __EMSCRIPTEN__
    static bool inHandler = false; // a JS hook that logs back must not recurse
    if (!inHandler) {
        inHandler = true;
        qmlrunner_js_on_log(level, message.toUtf8().constData());
        inHandler = false;
    }
    // Keep Qt's default output too: it goes to the browser console.
    if (g_previousHandler)
        g_previousHandler(type, context, message);
#else
    // A Windows GUI build would send the default output to the debugger only.
    Q_UNUSED(context);
    std::fprintf(stderr, "[%s] %s\n", level, qPrintable(message));
    if (type == QtFatalMsg)
        std::abort();
#endif
}

// `import QtQuick.Controls`, with an optional version, alias or `;`, but not
// `import QtQuick.Controls.Material` or `.impl`.
const QRegularExpression kControlsImport(
    QStringLiteral(R"((^[ \t]*import[ \t]+QtQuick\.Controls)(?=[ \t\r]|;|$))"),
    QRegularExpression::MultilineOption);

// Same line count, so error line numbers still match the snippet the page shows.
QString applyStyle(QString source, const QString &style)
{
    return source.replace(kControlsImport, QStringLiteral("\\1.") + style);
}

QString normalizeStyle(const QString &name)
{
    for (const QString &style : kStyles) {
        if (style.compare(name.trimmed(), Qt::CaseInsensitive) == 0)
            return style;
    }
    return QString();
}

class Runner : public QObject
{
public:
    explicit Runner(const QString &initialStyle)
        : m_style(initialStyle)
    {
        m_host = new QQuickWindow;
        m_host->setTitle(QStringLiteral("QML Runner"));
        m_host->setColor(Qt::white);
        connect(m_host, &QQuickWindow::widthChanged, this, &Runner::layoutItem);
        connect(m_host, &QQuickWindow::heightChanged, this, &Runner::layoutItem);
    }

    ~Runner() override
    {
        destroyRoot();
        delete m_engine;
        delete m_host;
    }

    void setQml(const QString &source)
    {
        m_source = source;
        scheduleReload();
    }

    void setStyle(const QString &name)
    {
        const QString style = normalizeStyle(name);
        if (style.isEmpty()) {
            emitLog("error", QStringLiteral("Unknown style \"%1\". Use one of: %2")
                                 .arg(name, kStyles.join(QStringLiteral(", "))));
            return;
        }
        if (style == m_style)
            return;
        m_style = style;
        scheduleReload();
    }

    QString currentStyle() const { return m_style; }

private:
    // Calls from JS can arrive at any time; do the real work from the Qt event
    // loop, and fold several quick calls (setStyle + setQml) into one reload.
    void scheduleReload()
    {
        if (m_reloadPending)
            return;
        m_reloadPending = true;
        QMetaObject::invokeMethod(this, [this] { reload(); }, Qt::QueuedConnection);
    }

    void destroyRoot()
    {
        if (!m_root)
            return;
        if (m_root.data() != m_host)
            delete m_root.data();
        m_root.clear();
        m_rootItem.clear();
    }

    void reload()
    {
        m_reloadPending = false;
        if (!m_engine) {
            // First load: this style becomes the process-wide QQuickStyle.
            QQuickStyle::setStyle(m_style);
            m_engine = new QQmlEngine(this);
#ifndef __EMSCRIPTEN__
            connect(m_engine, &QQmlEngine::quit, qApp, &QCoreApplication::quit,
                    Qt::QueuedConnection);
#endif
        }

        destroyRoot();
        m_engine->clearComponentCache();

        QQmlComponent component(m_engine);
        component.setData(applyStyle(m_source, m_style).toUtf8(), kSnippetUrl);
        QObject *object = component.isReady() ? component.create() : nullptr;
        if (!object) {
            reportErrors(component.errors());
            showHost();
            return;
        }

        if (auto *window = qobject_cast<QQuickWindow *>(object)) {
            // Window / ApplicationWindow root: show it instead of the host.
            m_root = window;
            m_host->hide();
            showWindow(window);
        } else if (auto *item = qobject_cast<QQuickItem *>(object)) {
            m_root = item;
            m_rootItem = item;
            // An item with no size of its own fills the page; one that has a
            // size (a Button, a fixed-size Rectangle) is centered.
            m_fillItem = item->width() <= 0 || item->height() <= 0;
            item->setParentItem(m_host->contentItem());
            layoutItem();
            showHost();
        } else {
            delete object;
            emitLog("error", QStringLiteral("The root object must be an Item or a Window, not %1")
                                 .arg(QString::fromLatin1(object->metaObject()->className())));
            emitStatus("error", QStringLiteral("root is not an Item or a Window"));
            showHost();
            return;
        }
        emitStatus("loaded", m_style);
    }

    void reportErrors(const QList<QQmlError> &errors)
    {
        QStringList lines;
        for (const QQmlError &error : errors) {
            emitLog("error", error.toString());
            lines << error.toString();
        }
        emitStatus("error", lines.join(QLatin1Char('\n')));
    }

    void layoutItem()
    {
        QQuickItem *item = m_rootItem.data();
        if (!item)
            return;
        if (m_fillItem) {
            item->setPosition(QPointF(0, 0));
            item->setSize(QSizeF(m_host->width(), m_host->height()));
        } else {
            item->setPosition(QPointF((m_host->width() - item->width()) / 2,
                                      (m_host->height() - item->height()) / 2));
        }
    }

    void showHost() { showWindow(m_host); }

    static void showWindow(QWindow *window)
    {
#ifdef __EMSCRIPTEN__
        // On WebAssembly a full-screen window fills the page's container element.
        window->showFullScreen();
#else
        if (window->width() < 100 || window->height() < 100)
            window->resize(800, 600);
        window->show();
#endif
    }

    QQmlEngine *m_engine = nullptr;
    QQuickWindow *m_host = nullptr;
    QPointer<QObject> m_root;
    QPointer<QQuickItem> m_rootItem;
    bool m_fillItem = false;
    bool m_reloadPending = false;
    QString m_source;
    QString m_style;
};

Runner *g_runner = nullptr;

QString readDefaultSnippet()
{
    QFile file(QStringLiteral(":/qt/qml/QmlRunner/Main.qml"));
    if (file.open(QIODevice::ReadOnly))
        return QString::fromUtf8(file.readAll());
    return QStringLiteral("import QtQuick\nRectangle { color: \"white\" }\n");
}

} // namespace

#ifdef __EMSCRIPTEN__
namespace {
void jsSetQml(const std::string &source)
{
    if (g_runner)
        g_runner->setQml(QString::fromStdString(source));
}

void jsSetStyle(const std::string &name)
{
    if (g_runner)
        g_runner->setStyle(QString::fromStdString(name));
}

std::string jsCurrentStyle()
{
    return g_runner ? g_runner->currentStyle().toStdString() : std::string();
}
} // namespace

EMSCRIPTEN_BINDINGS(qmlrunner)
{
    emscripten::function("setQml", &jsSetQml);
    emscripten::function("setStyle", &jsSetStyle);
    emscripten::function("currentStyle", &jsCurrentStyle);
}
#endif

int main(int argc, char *argv[])
{
    g_previousHandler = qInstallMessageHandler(messageHandler);

    // Read our arguments before QGuiApplication, which consumes "--style".
    QStringList args;
    for (int i = 0; i < argc; ++i)
        args << QString::fromLocal8Bit(argv[i]);

    QGuiApplication app(argc, argv);

    QString style = QStringLiteral("Basic");
    QString source = readDefaultSnippet();

    for (int i = 1; i < args.size(); ++i) {
        if (args[i] == QLatin1String("--style") && i + 1 < args.size()) {
            const QString s = normalizeStyle(args[++i]);
            if (!s.isEmpty())
                style = s;
            else
                emitLog("error", QStringLiteral("Unknown style \"%1\"").arg(args[i]));
        } else {
#ifndef __EMSCRIPTEN__
            QFile file(args[i]);
            if (file.open(QIODevice::ReadOnly))
                source = QString::fromUtf8(file.readAll());
            else
                emitLog("error", QStringLiteral("Cannot open %1").arg(args[i]));
#endif
        }
    }

    // Heap-allocated on purpose: on WebAssembly app.exec() returns to the browser
    // without unwinding main(), and the runner must outlive this stack frame.
    g_runner = new Runner(style);
    g_runner->setQml(source);
    emitStatus("ready", style);

    return app.exec();
}
