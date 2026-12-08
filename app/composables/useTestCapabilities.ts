export function useTestCapabilities() {
  const {loggingPresentation,loggingRouteBase}=useRuntimeConfig().public
  return [
    ...(loggingPresentation?[{name:'Logging',path:loggingRouteBase,logo:'/logging-logo.png',description:'Explore technical diagnostics through the standard Logging workspace.'}]:[]),
    {name:'Theme Manager',path:'/theme-manager',logo:'/theme-manager-logo.png',description:'Exercise theme selection, creation, editing and preview with the built-in test store.'}
  ]
}
