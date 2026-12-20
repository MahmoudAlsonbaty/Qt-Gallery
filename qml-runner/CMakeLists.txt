cmake_minimum_required(VERSION 3.21)

project(QmlRunner VERSION 1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Every module a gallery snippet may import. Listing them here makes a missing
# module fail at configure time instead of at runtime in the browser.
find_package(Qt6 6.5 REQUIRED COMPONENTS
    Core
    Gui
    Qml
    Quick
    QuickControls2
    QuickLayouts
    QuickShapes
    QuickEffects
    QuickDialogs2
    QuickParticles
)

qt_standard_project_setup(REQUIRES 6.5)

# The target name becomes the output file names (qmlrunner.html/.js/.wasm) and the
# JS entry function (window.qmlrunner_entry), so it must be a valid JS identifier.
qt_add_executable(qmlrunner main.cpp)

# Qt for WebAssembly is a static build: only QML plugins that qmlimportscanner
# sees in the project's own .qml files get linked in. Snippets arrive at runtime,
# so Imports.qml names every module (and every Controls style) we want available.
qt_add_qml_module(qmlrunner
    URI QmlRunner
    VERSION 1.0
    QML_FILES
        Main.qml
        Imports.qml
)

target_link_libraries(qmlrunner PRIVATE
    Qt6::Core
    Qt6::Gui
    Qt6::Qml
    Qt6::Quick
    Qt6::QuickControls2
    Qt6::QuickLayouts
    Qt6::QuickShapes
    Qt6::QuickEffects
    Qt6::QuickDialogs2
    Qt6::QuickParticles
)

# Precompiled shaders for the ShaderEffect page, built from src/graphics/shadereffect/shaders
# by scripts/build-shaders.mjs. They live next to the snippet's URL
# (qrc:/snippet/Snippet.qml), so a snippet can say fragmentShader: "shaders/ripple.frag.qsb".
file(GLOB GALLERY_SHADERS RELATIVE ${CMAKE_CURRENT_SOURCE_DIR} CONFIGURE_DEPENDS shaders/*.qsb)
qt_add_resources(qmlrunner "gallery_shaders"
    PREFIX "/snippet"
    FILES ${GALLERY_SHADERS}
)

if(EMSCRIPTEN)
    # setQml / setStyle are exported with EMSCRIPTEN_BINDINGS.
    target_link_options(qmlrunner PRIVATE -lembind)
endif()
