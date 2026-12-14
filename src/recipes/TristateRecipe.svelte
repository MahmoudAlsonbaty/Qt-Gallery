<script lang="ts">
  import RecipeFrame from './RecipeFrame.svelte';
  import CheckBox from '../replicas/CheckBox.svelte';

  const names = ['Photos', 'Documents', 'Music'];
  let children = $state(names.map((text, i) => ({ text, checkState: i === 0 ? 'Checked' : 'Unchecked', spacing: 6 })));
  // tristate is false: a click goes Unchecked → Checked, and PartiallyChecked → Checked.
  let parent = $state({ text: 'Back up everything', checkState: 'PartiallyChecked', tristate: false, spacing: 6 });

  function syncParent() {
    const on = children.filter((c) => c.checkState === 'Checked').length;
    parent.checkState = on === 0 ? 'Unchecked' : on === children.length ? 'Checked' : 'PartiallyChecked';
  }
  function parentClicked(signal: string) {
    if (signal !== 'checkStateChanged') return;
    const all = parent.checkState === 'Checked' ? 'Checked' : 'Unchecked';
    for (const c of children) c.checkState = all;
  }

  const code = `import QtQuick
import QtQuick.Controls

Column {
    ButtonGroup {
        id: childGroup
        exclusive: false
        checkState: parentBox.checkState
    }

    CheckBox {
        id: parentBox
        text: "Back up everything"
        // Shows PartiallyChecked when only some children are on
        checkState: childGroup.checkState
    }

    Repeater {
        model: ["Photos", "Documents", "Music"]
        CheckBox {
            text: modelData
            leftPadding: indicator.width + 16
            ButtonGroup.group: childGroup
        }
    }
}`;
</script>

<RecipeFrame title="A “select all” box with a partial state" {code}>
  <div class="col">
    <CheckBox bind:values={parent} emit={parentClicked} />
    {#each children as _, i}
      <div class="child"><CheckBox bind:values={children[i]} emit={(s) => s === 'checkStateChanged' && syncParent()} /></div>
    {/each}
  </div>
</RecipeFrame>

<style>
  .col { display: flex; flex-direction: column; align-items: flex-start; }
  .child { padding-left: 34px; }
</style>
