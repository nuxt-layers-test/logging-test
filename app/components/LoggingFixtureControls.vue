<script setup lang="ts">
const sources=['authentication','authorisation','identity','scheduler','storage','mailer','infrastructure']
const source=ref('authentication')
const records=ref<{id:string;code:string;severity:string;receiptTime:string;correlation?:string}[]>([])
const status=ref('')
const busy=ref(false)
let generation=0
async function load(){
 const current=++generation
 busy.value=true;records.value=[];status.value=''
 try{
  const now=Date.now()
  const result=await $fetch<{status:string;records?:typeof records.value}>('/api/logging/operation',{
   method:'POST',headers:{'x-logging-request':'1'},body:{operation:'records',input:{tenantId:'fixture-a',source:source.value,from:new Date(now-86400000).toISOString(),to:new Date(now).toISOString(),limit:100}}
  })
  if(current===generation){status.value=result.status;records.value=result.records??[]}
 }catch{if(current===generation)status.value='Request failed'}
 finally{if(current===generation)busy.value=false}
}
watch(source,load)
onMounted(load)
</script>
<template>
 <section class="rounded-card border border-edge-base-default bg-fill-base-default p-step-md mb-step-md text-pen-base-default" aria-labelledby="fixture-title">
  <h2 id="fixture-title" class="text-heading font-bold">Local synthetic diagnostics</h2>
  <p class="text-body text-pen-muted-default">Tenant fixture-a · receipt times in the last 24 hours. Use the same scope in the Logging forms below.</p>
  <div class="flex flex-wrap items-end gap-step-sm my-step-sm">
   <label class="grid gap-step-xs">Fixture source<select v-model="source" class="rounded-control border border-edge-input-default bg-fill-input-default text-pen-input-default p-step-xs focus-visible:outline-focus focus-visible:outline-edge-input-focus"><option v-for="item in sources" :key="item">{{ item }}</option></select></label>
   <button type="button" class="rounded-control border border-edge-primary-default bg-fill-primary-default text-pen-primary-default p-step-xs focus-visible:outline-focus focus-visible:outline-edge-primary-focus" :disabled="busy" @click="load">Refresh fixture records</button>
  </div>
  <p role="status">{{ busy?'Loading fixture records…':status+' — '+records.length+' records' }}</p>
  <details v-if="records.length" class="mt-step-sm"><summary>Show fixture records</summary>
   <div class="overflow-x-auto"><table class="w-full text-body"><thead><tr><th scope="col">Code</th><th scope="col">Severity</th><th scope="col">Receipt time (UTC)</th><th scope="col">Record ID</th></tr></thead><tbody><tr v-for="record in records" :key="record.id"><td>{{record.code}}</td><td>{{record.severity}}</td><td>{{record.receiptTime}}</td><td><NuxtLink class="text-pen-link-default" :to="'/logging/records/'+encodeURIComponent(record.id)">{{record.id}}</NuxtLink></td></tr></tbody></table></div>
  </details>
 </section>
</template>
