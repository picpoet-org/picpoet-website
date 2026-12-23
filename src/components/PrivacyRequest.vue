<script setup>
import { ref } from 'vue';
import { useSession } from '../composables/useSession.mjs';
const { kind } = defineProps({ kind: { type: String, required: true } });
const { t, busy, action, request, failure } = useSession();
const contact = ref(''),
  detail = ref(''),
  confirmed = ref(false),
  receipt = ref(''),
  status = ref('');
async function submit() {
  if (!confirmed.value || !detail.value || !contact.value || receipt.value) return;
  status.value = '';
  await action(kind, status, async (ticket) => {
    const result = await request(ticket, '/requests', {
      kind,
      confirm: true,
      contact: contact.value,
      detail: detail.value,
    });
    if (!result?.id) throw failure('http.generic');
    receipt.value = result.id;
    contact.value = detail.value = '';
  });
}
</script>
<template>
  <div class="notice">
    <p v-if="receipt" role="status">
      {{ t('privacy.received') }} <strong>{{ receipt }}</strong>
    </p>
    <form v-else method="post" @submit.prevent="submit">
      <label
        >{{ t('privacy.email')
        }}<input v-model.trim="contact" required type="email" maxlength="254" autocomplete="email"
      /></label>
      <label
        >{{ t(kind === 'deletion' ? 'privacy.accountHint' : 'privacy.question')
        }}<textarea v-model.trim="detail" rows="4" maxlength="4000" required></textarea>
      </label>
      <small>{{ t('privacy.safety') }}</small>
      <label
        ><input v-model="confirmed" type="checkbox" required />
        {{ t(kind === 'deletion' ? 'privacy.confirm' : 'privacy.consent') }}</label
      >
      <button
        type="submit"
        class="button primary"
        :disabled="busy.has(kind) || !confirmed || !contact || !detail"
      >
        {{ t(kind === 'deletion' ? 'privacy.submit' : 'privacy.send') }}
      </button>
      <span role="status">{{ status }}</span>
    </form>
  </div>
</template>
<style scoped>
form {
  display: grid;
  gap: 1rem;
  min-width: 0;
}
label {
  display: block;
  min-width: 0;
}
input[type='email'],
textarea {
  display: block;
  box-sizing: border-box;
  width: 100%;
  margin-top: 0.4rem;
  padding: 0.75rem;
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0.08rem solid currentColor;
  border-radius: 0.5rem;
}
input[type='checkbox'] {
  inline-size: 1.2em;
  block-size: 1.2em;
  vertical-align: middle;
}
button {
  justify-self: start;
  white-space: normal;
}
strong {
  overflow-wrap: anywhere;
}
</style>
