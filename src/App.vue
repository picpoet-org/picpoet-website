<script setup>
import SiteHeader from './components/SiteHeader.vue';
import SiteFooter from './components/SiteFooter.vue';
import { provideSession } from './composables/useSession.mjs';
import { RouterView, useRoute } from 'vue-router';
const route = useRoute();
provideSession();
</script>
<template>
  <SiteHeader />
  <RouterView :key="route.path + JSON.stringify(route.query)" />
  <SiteFooter />
</template>
