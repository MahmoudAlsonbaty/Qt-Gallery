<script lang="ts">
  import RecipeFrame from './RecipeFrame.svelte';
  import Button from '../replicas/Button.svelte';

  const names = ['Day', 'Week', 'Month'];
  let checked = $state(1);
  const buttons = $state(names.map((text, i) => ({ text, checkable: true, checked: i === 1, display: 'TextBesideIcon' })));

  // Exclusive: checking one unchecks the others, like ButtonGroup does.
  $effect(() => {
    const now = buttons.findIndex((b, i) => b.checked && i !== checked);
    if (now >= 0) checked = now;
    buttons.forEach((b, i) => (b.checked = i === checked));
  });

  const code = `import QtQuick
import QtQuick.Controls

Row {
    spacing: 6

    ButtonGroup { id: range }    // exclusive by default

    Repeater {
        model: ["Day", "Week", "Month"]
        Button {
            required property string modelData
            text: modelData
            checkable: true
            checked: modelData === "Week"
            ButtonGroup.group: range
        }
    }
}
// range.checkedButton.text  →  "${names[checked]}"`;
</script>

<RecipeFrame title="Exclusive checkable buttons with ButtonGroup" {code}>
  <div class="row">
    {#each buttons as b, i (i)}
      <Button bind:values={buttons[i]} />
    {/each}
  </div>
</RecipeFrame>

<style>
  .row { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
</style>
