import { connect } from 'cloudflare:sockets';
import { handle } from './api.js';
import { tick } from './dispatch.js';
import { submit } from './smtp.js';
import { set } from './store.js';

const send = (env, recipient, message) => submit(connect, env, recipient, message);
export default {
  fetch(request, env) { return handle(request, env, send); },
  async scheduled(_controller, env) {
    try {
      await tick(env, send);
    } catch {
      await set(env, 'last', JSON.stringify({ time: Date.now(), state: 'error' })).catch(() => {});
      throw new Error('Reset Radar scheduled check failed');
    }
  },
};
