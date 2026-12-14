import type { Component } from 'svelte';
import Button from './Button.svelte';
import Slider from './Slider.svelte';
import ListView from './ListView.svelte';

// Map a component's `replica` field to its Svelte implementation.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const replicas: Record<string, Component<any>> = {
  Button,
  Slider,
  ListView,
};
