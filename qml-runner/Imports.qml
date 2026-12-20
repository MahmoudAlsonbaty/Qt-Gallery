// Never instantiated. This file exists so that qmlimportscanner links every QML
// module a runtime snippet may import into the static WebAssembly build.
// Add an import here (and its Qt6 component in CMakeLists.txt) to make a new
// module available to snippets.
import QtQml
import QtQml.Models
import QtQuick
import QtQuick.Window
import QtQuick.Controls
import QtQuick.Controls.Basic as Basic
import QtQuick.Controls.Material as Material
import QtQuick.Controls.Universal as Universal
import QtQuick.Controls.Fusion as Fusion
import QtQuick.Templates as T
import QtQuick.Layouts
import QtQuick.Shapes
import QtQuick.Effects
import QtQuick.Particles
import QtQuick.Dialogs

Item {}
