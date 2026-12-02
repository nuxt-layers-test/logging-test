// Loopback-only independent acceptance fixture; never deploy publicly.
export default defineNuxtConfig({
  // Nuxt's serial builders add the legacy option after assembling Vite configuration.
  // Vite's mutable config hook runs before resolution and deprecation diagnostics.
  vite: {
    plugins: [{
      name: 'test-host-css-sourcemap-compatibility',
      enforce: 'pre',
      config(config) {
        const legacy = config.css?.devSourcemap
        if (legacy === undefined || !config.css) return
        delete config.css.devSourcemap
        const dev = config.dev ??= {}
        const previous = dev.sourcemap
        dev.sourcemap = typeof previous === 'boolean'
          ? { js: previous, css: previous }
          : { ...previous, css: previous?.css ?? legacy }
      },
    }],
  },
 compatibilityDate:'2025-07-15',
 modules:['@nuxt/ui'],
 ui:{colorMode:false},
 devtools:{enabled:false},
 app:{head:{htmlAttrs:{lang:'en-GB'},title:'Logging acceptance | Nuxt Layers Test'}},
 extends:['@nuxt-layers/theme-manager','@nuxt-layers/logging/nuxt'],
 devServer:{host:'127.0.0.1',port:3107},
 runtimeConfig:{themeManager:{mode:'test'},logging:{presentation:true,origin:'http://127.0.0.1:3107'},public:{loggingPresentation:true,loggingQueryDefaults:{tenantId:'fixture-a',source:'authentication',sources:['authentication','authorisation','identity','scheduler','storage','mailer','infrastructure'],autoLoad:true}}},
 css:['~/assets/css/logging-test.css'],
})
