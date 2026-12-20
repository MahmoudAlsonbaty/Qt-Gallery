import type { Component } from 'svelte';
import Button from './Button.svelte';
import CheckBox from './CheckBox.svelte';
import RadioButton from './RadioButton.svelte';
import Switch from './Switch.svelte';
import Slider from './Slider.svelte';
import SpinBox from './SpinBox.svelte';
import ProgressBar from './ProgressBar.svelte';
import BusyIndicator from './BusyIndicator.svelte';
import ListView from './ListView.svelte';
import Pane from './Pane.svelte';
import RoundButton from './RoundButton.svelte';
import Dial from './Dial.svelte';
import TextField from './TextField.svelte';
import ComboBox from './ComboBox.svelte';
import Frame from './Frame.svelte';
import RangeSlider from './RangeSlider.svelte';
import TextArea from './TextArea.svelte';
import DelayButton from './DelayButton.svelte';
import GroupBox from './GroupBox.svelte';
import ToolTip from './ToolTip.svelte';
import ToolButton from './ToolButton.svelte';
import Tumbler from './Tumbler.svelte';
import PageIndicator from './PageIndicator.svelte';
import TabBar from './TabBar.svelte';
import ScrollBar from './ScrollBar.svelte';
import NumberAnimation from './NumberAnimation.svelte';
import ColorAnimation from './ColorAnimation.svelte';
import SpringAnimation from './SpringAnimation.svelte';
import Behavior from './Behavior.svelte';
import States from './States.svelte';
import Transition from './Transition.svelte';
import SequentialAnimation from './SequentialAnimation.svelte';
import ParallelAnimation from './ParallelAnimation.svelte';
import PropertyAnimation from './PropertyAnimation.svelte';
import RotationAnimation from './RotationAnimation.svelte';
import SmoothedAnimation from './SmoothedAnimation.svelte';
import PauseAnimation from './PauseAnimation.svelte';
import AnchorAnimation from './AnchorAnimation.svelte';

// Map a component's `replica` field to its Svelte implementation.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const replicas: Record<string, Component<any>> = {
  Button,
  CheckBox,
  RadioButton,
  Switch,
  Slider,
  SpinBox,
  ProgressBar,
  BusyIndicator,
  ListView,
  Pane,
  RoundButton,
  Dial,
  TextField,
  ComboBox,
  Frame,
  RangeSlider,
  TextArea,
  DelayButton,
  GroupBox,
  ToolTip,
  ToolButton,
  Tumbler,
  PageIndicator,
  TabBar,
  ScrollBar,
  NumberAnimation,
  ColorAnimation,
  SpringAnimation,
  Behavior,
  States,
  Transition,
  SequentialAnimation,
  ParallelAnimation,
  PropertyAnimation,
  RotationAnimation,
  SmoothedAnimation,
  PauseAnimation,
  AnchorAnimation,
};
