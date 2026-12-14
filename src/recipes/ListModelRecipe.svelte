<script lang="ts">
  import { flip } from 'svelte/animate';
  import { fly, scale } from 'svelte/transition';
  import RecipeFrame from './RecipeFrame.svelte';

  const COLORS = ['#41cd52', '#5aa8ff', '#a58bff', '#ff7ab6', '#f5b544', '#4fd1c5'];
  const FRUIT = ['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry', 'Fig', 'Grape', 'Kiwi', 'Lemon', 'Mango'];
  let n = 3;
  let model = $state([0, 1, 2].map((i) => ({ id: i, name: FRUIT[i], color: COLORS[i] })));

  function append() {
    model.push({ id: n, name: FRUIT[n % FRUIT.length], color: COLORS[n % COLORS.length] });
    n++;
  }
  function insertTop() {
    model.unshift({ id: n, name: FRUIT[n % FRUIT.length], color: COLORS[n % COLORS.length] });
    n++;
  }
  const remove = (id: number) => (model = model.filter((m) => m.id !== id));

  const code = `ListModel { id: fruits
    ListElement { name: "Apple" }
}

ListView {
    model: fruits
    spacing: 4
    delegate: ItemDelegate {
        required property string name
        required property int index
        text: name
        onClicked: fruits.remove(index)
    }
    // Transitions animate items as the model changes
    add: Transition {
        NumberAnimation { property: "opacity"; from: 0; to: 1; duration: 200 }
        NumberAnimation { property: "scale"; from: 0.6; to: 1; duration: 200 }
    }
    remove: Transition {
        NumberAnimation { property: "opacity"; to: 0; duration: 200 }
    }
    displaced: Transition {
        NumberAnimation { properties: "x,y"; duration: 250; easing.type: Easing.OutCubic }
    }
}

Button { text: "Append"; onClicked: fruits.append({ name: "Mango" }) }
Button { text: "Insert at 0"; onClicked: fruits.insert(0, { name: "Kiwi" }) }`;
</script>

<RecipeFrame title="ListModel + add / remove / displaced transitions" {code}>
  <div class="wrap">
    <div class="actions">
      <button onclick={append}>append()</button>
      <button onclick={insertTop}>insert(0, …)</button>
    </div>
    <ul>
      {#each model as m (m.id)}
        <li animate:flip={{ duration: 250 }} in:scale={{ start: 0.6, duration: 200 }} out:fly={{ x: 40, duration: 200 }}>
          <button onclick={() => remove(m.id)} title="Click to remove">
            <span class="dot" style:background={m.color}></span>{m.name}
            <span class="x">remove</span>
          </button>
        </li>
      {/each}
    </ul>
  </div>
</RecipeFrame>

<style>
  .wrap { width: 100%; max-width: 280px; }
  .actions { display: flex; gap: 6px; margin-bottom: 10px; }
  .actions button {
    flex: 1; height: 32px; border: none; cursor: pointer; font: 500 12.5px var(--mono);
    background: var(--q-accent); color: var(--q-on-accent); border-radius: min(var(--q-radius), 8px);
  }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; min-height: 140px; }
  li button {
    display: flex; align-items: center; gap: 10px; width: 100%; height: 40px; padding: 0 12px;
    border: none; background: color-mix(in srgb, var(--q-text) 5%, transparent); color: var(--q-text);
    font: 14px var(--q-font); cursor: pointer; border-radius: 6px; text-align: left;
  }
  li button:hover { background: var(--q-item-down); }
  .dot { width: 8px; height: 8px; border-radius: 50%; }
  .x { margin-left: auto; font-size: 11px; color: var(--q-text-dim); opacity: 0; transition: opacity 0.15s; }
  li button:hover .x { opacity: 1; }
</style>
