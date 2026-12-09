<script setup lang="ts">
const actor=ref('parent'),token=ref(''),error=ref('')
async function signIn(){
 error.value=''
 try{await $fetch('/api/test-session',{method:'POST',body:{actor:actor.value,token:token.value}});token.value='';await navigateTo('/logging')}
 catch{token.value='';error.value='Session or presentation access refused.'}
}
</script>
<template>
 <section class="max-w-lg space-y-step-md">
  <h1 class="text-title font-bold">Local test sign-in</h1>
  <p>Test identities only; never use production credentials.</p>
  <form class="grid gap-step-md" @submit.prevent="signIn">
   <label class="grid gap-step-xs">Role<select v-model="actor" class="border border-edge-base-default rounded-control p-step-sm"><option v-for="a in ['parent','child','sibling','denied']" :key="a">{{a}}</option></select></label>
   <label class="grid gap-step-xs">Test token<input v-model="token" type="password" autocomplete="off" required class="border border-edge-base-default rounded-control p-step-sm"></label>
   <button class="rounded-control bg-fill-primary-default text-pen-primary-default p-step-sm" type="submit">Sign in</button>
   <p v-if="error" role="alert">{{error}}</p>
  </form>
 </section>
</template>
