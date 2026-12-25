<script setup>
import { useSite } from '../i18n/context.mjs';
import PrivacyRequest from '../components/PrivacyRequest.vue';
const { t } = useSite();
</script>
<template>
  <main id="main" class="shell" tabindex="-1">
    <section class="page-header">
      <h1>{{ t('meta.privacy.title') }}</h1>
      <p class="lede">{{ t('meta.privacy.description') }}</p>
      <a href="mailto:service1@jqknono.com">service1@jqknono.com</a>
    </section>
    <div class="content-grid">
      <aside class="side-nav">
        <nav :aria-label="t('nav.privacy')">
          <a href="#data">{{ t('privacy.data') }}</a>
          <a href="#storage">{{ t('privacy.storage') }}</a>
          <a href="#delete">{{ t('nav.deletion') }}</a>
          <a href="#contact">{{ t('privacy.contact') }}</a>
        </nav>
      </aside>
      <div class="content">
        <section id="data">
          <h2>{{ t('privacy.data') }}</h2>
          <p v-for="key in ['official', 'custom', 'account', 'billing', 'report']" :key="key">
            {{ t('privacy.' + key) }}
          </p>
        </section>
        <section id="storage">
          <h2>{{ t('privacy.storage') }}</h2>
          <p>{{ t('privacy.retention') }}</p>
          <p>{{ t('privacy.device') }}</p>
        </section>
        <section id="delete">
          <h2>{{ t('nav.deletion') }}</h2>
          <p>{{ t('privacy.erase') }}</p>
          <p>{{ t('privacy.keep') }}</p>
          <a class="text-link" href="https://play.google.com/store/account/subscriptions">{{
            t('privacy.cancel')
          }}</a>
          <PrivacyRequest kind="deletion" />
        </section>
        <section id="contact">
          <h2>{{ t('privacy.contact') }}</h2>
          <p>{{ t('privacy.rights') }} <a href="mailto:service1@jqknono.com">service1@jqknono.com</a></p>
          <PrivacyRequest kind="privacy" />
        </section>
      </div>
    </div>
  </main>
</template>
