<script setup>
import ShareImageOptions from '../components/ShareImageOptions.vue';
import PhotoInformation from '../components/PhotoInformation.vue';
import { useSession } from '../composables/useSession.mjs';
import { useGeneration } from '../composables/useGeneration.mjs';
import SessionGate from '../components/SessionGate.vue';
import WaitingPoems from '../components/WaitingPoems.vue';
const session = useSession();
const { t, href, asset, verified, busy, remaining, periodGrantNote } = session;
const {
  resultInfo,
  preferencesStatus,
  hasGenerationContent,
  cardPhotoURL,
  includePhoto,
  setIncludePhoto,
  fillPhoto,
  setFillPhoto,
  includeInvitation,
  setIncludeInvitation,
  image,
  photoURL,
  caption,
  imageStatus,
  task,
  polling,
  generationStatus,
  poem,
  expiry,
  cardURL,
  cardName,
  cardStatus,
  copyStatus,
  copyFallback,
  poemText,
  canShare,
  pick,
  copy,
  query,
  submit,
  pause,
  newTask,
  share,
} = useGeneration(session);
</script>
<template>
  <main id="main" class="shell" tabindex="-1">
    <section class="create-intro">
      <p class="eyebrow">{{ t('common.eyebrow') }}</p>
      <h1>{{ t('create.title') }}</h1>
      <p class="lede">{{ t('create.intro') }}</p>
    </section>
    <SessionGate :session="session" />
    <div class="creation-toolbar">
      <p id="balance">
        {{
          verified ? t('session.balance', remaining ?? { gifted: '—', purchased: '—' }) : t('create.balance')
        }}
        <small v-if="periodGrantNote">{{ periodGrantNote }}</small>
      </p>
      <button
        id="refresh-balance"
        class="button secondary"
        type="button"
        :disabled="!verified || busy.has('balance')"
        @click="session.action('balance', session.status, (ticket) => session.refreshBalance(ticket))"
      >
        {{ t('create.refresh') }}</button><a class="text-link" :href="href('account.html#purchase')">{{
        t('create.manage')
      }}</a
      ><a class="text-link" :href="href('works.html')">{{ t('create.works') }}</a>
    </div>
    <div class="create-workspace">
      <div class="create-controls">
        <section class="create-panel" aria-labelledby="compose-title">
          <h2 id="compose-title">{{ t('create.compose') }}</h2>
          <p class="fine-print">
            <a class="text-link" :href="href('account.html#creation-preferences')">{{
              t('preferences.title')
            }}</a>
            · {{ t('preferences.nextTask') }}
          </p>
          <p v-if="preferencesStatus" role="status" class="fine-print">{{ preferencesStatus }}</p>
          <p v-if="!hasGenerationContent" role="status" class="fine-print">
            {{ t('preferences.enableContent') }}
          </p>
          <form id="create-form" @submit.prevent="!task && submit()">
            <fieldset
              id="generation-inputs"
              :disabled="!verified || !!task || busy.has('image') || busy.has('task')"
            >
              <div class="image-picker">
                <label for="image">{{ t('create.pick') }}</label><input
                  id="image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  aria-describedby="image-help"
                  @change="pick"
                />
                <p id="image-help" class="fine-print">{{ t('create.imageHelp') }}</p>
              </div>
              <figure id="photo-preview" :hidden="!photoURL">
                <img id="photo" :src="photoURL || undefined" :alt="t('create.photoAlt')" />
                <figcaption id="photo-caption">{{ caption }}</figcaption>
              </figure>
              <button
                id="generate"
                type="submit"
                class="button primary"
                :disabled="!image || !verified || !!task || busy.has('image') || !hasGenerationContent"
                :aria-busy="busy.has('task')"
              >
                {{ t(busy.has('image') ? 'create.processing' : 'create.generate') }}
              </button>
            </fieldset>
          </form>
          <p id="image-status" class="fine-print" role="status" aria-live="polite">{{ imageStatus }}</p>
          <p
            id="generation-status"
            class="create-status"
            :class="{ 'task-progress': busy.has('task') && !task?.terminal }"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {{ generationStatus }}
          </p>
          <WaitingPoems :active="polling && ['queued', 'running'].includes(task?.status)" />
          <div class="actions task-actions">
            <button
              id="resume-generation"
              class="button secondary"
              type="button"
              :hidden="!task || busy.has('task') || !!resultInfo"
              @click="query"
            >
              {{ t('waiting.resume') }}</button><button
              id="retry-generation"
              class="button secondary"
              type="button"
              :hidden="!task?.attempt || busy.has('task') || task?.terminal"
              @click="submit"
            >
              {{ t('create.retry') }}</button
            ><button
              id="new-generation"
              class="button secondary"
              type="button"
              :hidden="!task?.terminal || busy.has('task')"
              :disabled="busy.has('card')"
              @click="newTask"
            >
              {{ t('create.new') }}
            </button>
          </div>
          <details id="task-details" :hidden="!task">
            <summary>{{ t('waiting.details') }}</summary>
            <button id="stop-poll" class="button secondary" type="button" :hidden="!polling" @click="pause">
              {{ t('waiting.pause') }}
            </button>
            <p id="generation-id" class="request-id">{{ task ? t('create.taskId', { id: task.id }) : '' }}</p>
            <p class="fine-print">{{ t('create.taskHelp') }}</p>
          </details>
        </section>
      </div>
      <section class="create-panel result-panel" aria-labelledby="result-title">
        <h2 id="result-title">{{ t('create.result') }}</h2>
        <div id="result-empty" class="empty-page" :hidden="!!resultInfo">
          <p class="preview-label">{{ t('create.preview') }}</p>
          <img
            class="preview-mark"
            :src="asset('assets/picpoet-mark.svg')"
            width="48"
            height="48"
            alt=""
            aria-hidden="true"
          /><span class="empty-title">{{ t('create.emptyTitle') }}</span>
          <p>{{ t('create.emptyHelp') }}</p>
        </div>
        <div id="result-content" :hidden="!resultInfo">
          <p id="result-expiry" class="fine-print">{{ expiry }}</p>
          <figure id="card-preview" :hidden="!cardURL">
            <img
              id="poem-card"
              :src="cardURL || undefined"
              :alt="t('sharing.cardAlt')"
              aria-describedby="poem-accessible"
            />
          </figure>
          <p id="card-status" class="create-status" role="status" aria-live="polite">{{ cardStatus }}</p>
          <div v-if="poem" class="actions share-actions">
            <a
              id="download-card"
              class="button primary"
              :href="cardURL || undefined"
              :download="cardName"
              :hidden="!cardURL"
              >{{ t('common.download') }}</a><button
              id="copy-poem"
              class="button secondary"
              type="button"
              :disabled="busy.has('copy')"
              @click="copy"
            >
              {{ t('sharing.copy') }}</button
            ><button
              id="share-card"
              class="button secondary"
              type="button"
              :hidden="!canShare"
              :disabled="busy.has('share')"
              @click="share"
            >
              {{ t('create.share') }}
            </button>
          </div>
          <div v-if="poem" class="share-options">
            <ShareImageOptions
              :has-photo="!!cardPhotoURL"
              :photo="includePhoto"
              :fill-photo="fillPhoto"
              @update:fill-photo="setFillPhoto"
              @update:photo="setIncludePhoto"
              :model-value="includeInvitation"
              :disabled="busy.has('card') || busy.has('share')"
              @update:model-value="setIncludeInvitation"
            />
          </div>
          <p id="copy-status" class="fine-print" role="status">{{ copyStatus }}</p>
          <textarea
            v-if="copyFallback"
            class="copy-fallback"
            :aria-label="t('sharing.selectText')"
            :value="poemText"
            readonly
            @focus="$event.target.select()"
          />
          <section
            v-if="poem"
            id="poem-accessible"
            class="poem-text"
            :class="{ 'sr-only': !!cardURL }"
            :aria-label="t('create.fullPoem')"
          >
            <h3 id="poem-title">{{ poem?.title }}</h3>
            <p id="poem-cipai">{{ poem?.cipai ? t('common.cipai', { name: poem.cipai }) : '' }}</p>
            <p id="poem-body">{{ poem?.body }}</p>
          </section>
          <PhotoInformation v-if="resultInfo" :info="resultInfo" :t="t" />
          <aside v-if="resultInfo" id="app-metadata-tip" class="notice" aria-labelledby="app-metadata-title">
            <h3 id="app-metadata-title">{{ t('appMetadata.title') }}</h3>
            <p>{{ t('appMetadata.description') }}</p>
            <figure class="details-hint">
              <img
                :src="asset('assets/images/metadata_details_hint.webp')"
                width="1200"
                height="800"
                loading="lazy"
                :alt="t('appMetadata.imageAlt')"
              />
              <figcaption>{{ t('appMetadata.imageCaption') }}</figcaption>
            </figure>
            <div class="actions">
              <a class="button secondary" :href="href('downloads.html')">{{ t('appMetadata.download') }}</a>
              <a class="text-link" :href="href('docs.html#app-save')">{{ t('appMetadata.learnMore') }}</a>
            </div>
          </aside>
        </div>
      </section>
    </div>
  </main>
</template>
