// Default snippet shown until the page calls setQml().
// The runner loads it as text, through the same path as setQml(), so it may
// only use the modules listed in Imports.qml.
import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

Pane {
    ColumnLayout {
        anchors.centerIn: parent
        spacing: 12

        Label {
            text: "Qt Quick runner is ready"
            font.pixelSize: 20
            Layout.alignment: Qt.AlignHCenter
        }

        RowLayout {
            spacing: 8
            Layout.alignment: Qt.AlignHCenter

            Button {
                text: "Button"
                onClicked: console.log("Button clicked")
            }
            CheckBox { text: "CheckBox"; checked: true }
            Switch { text: "Switch" }
        }

        Slider {
            from: 0; to: 100; value: 40
            Layout.fillWidth: true
        }
    }
}
