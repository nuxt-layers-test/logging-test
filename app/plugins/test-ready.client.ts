// Independent test-host readiness marker; not part of the Logging public contract.
export default defineNuxtPlugin(app=>{
 app.hook('app:mounted',()=>{
  document.documentElement.setAttribute('data-test-ready','true')
 })
})
