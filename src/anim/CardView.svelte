<script lang="ts">
  // The contact card the States and Transition pages animate. Purely presentational.
  import type { CardProps } from './stateCard';
  let { p, onclick }: { p: CardProps; onclick?: () => void } = $props();
</script>

<button class="card" style:height="{p['card.height']}px" style:background={p['card.color']} style:opacity={p['card.opacity']} {onclick}>
  <div class="head">
    <span class="avatar" style:transform="scale({p['avatar.scale']})">AL</span>
    <span class="who"><b>Ada Lovelace</b><small>Engineering</small></span>
    <span class="badge" style:opacity={p['badge.opacity']} style:transform="scale({0.5 + 0.5 * p['badge.opacity']})">✓</span>
  </div>
  <div class="details" style:opacity={p['details.opacity']}>
    <span>✉ ada@example.com</span>
    <span>☎ +44 20 7946 0000</span>
    <span>⌂ London office, floor 3</span>
  </div>
</button>

<style>
  .card {
    position: relative; width: 260px; border-radius: 14px; overflow: hidden; border: none; padding: 0; cursor: pointer;
    text-align: left; color: #fff; font-family: var(--q-font); box-shadow: 0 10px 26px -12px rgba(0, 0, 0, 0.6);
  }
  .head { display: flex; align-items: center; gap: 12px; height: 64px; padding: 0 14px; }
  .avatar {
    width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; flex: none;
    background: linear-gradient(135deg, #5aa8ff, #a58bff); font: 700 12px var(--q-font);
  }
  .who { display: flex; flex-direction: column; flex: 1; }
  .who b { font-size: 14px; }
  .who small { font-size: 11.5px; opacity: 0.65; }
  .badge { width: 22px; height: 22px; border-radius: 50%; background: #41cd52; color: #07130a; display: grid; place-items: center; font: 700 12px var(--q-font); }
  .details { display: flex; flex-direction: column; gap: 6px; padding: 0 14px 0 62px; font-size: 12px; opacity: 0.85; }
</style>
