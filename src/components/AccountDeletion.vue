<script setup>
import { useSite } from '../i18n/context.mjs';
import PrivacyRequest from './PrivacyRequest.vue';
const { t } = useSite();
</script>
<template>
  <p>{{ t('privacy.erase') }}</p>
  <p>{{ t('privacy.keep') }}</p>
  <a class="text-link" href="https://play.google.com/store/account/subscriptions">{{
    t('privacy.cancel')
  }}</a>
  <PrivacyRequest kind="deletion" />
</template>
