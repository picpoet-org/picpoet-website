<script setup>
import { useSite } from '../i18n/context.mjs';
import AccountDeletion from '../components/AccountDeletion.vue';
const { t, href } = useSite();
</script>
<template>
  <main id="main" class="shell content deletion" tabindex="-1">
    <h1>{{ t('meta.deletion.title') }}</h1>
    <AccountDeletion />
    <a class="text-link" :href="href('privacy.html')">{{ t('nav.privacy') }}</a>
    <p>{{ t('privacy.contact') }} <a href="mailto:service1@jqknono.com">service1@jqknono.com</a></p>
  </main>
</template>
<style scoped>
.deletion {
  max-inline-size: 46rem;
  padding-block: clamp(1.5rem, 5vw, 4rem);
  overflow-wrap: anywhere;
}
.deletion h1 {
  font-size: clamp(1.75rem, 4vw, 2.75rem);
  text-wrap: balance;
}
</style>
