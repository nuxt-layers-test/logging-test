// Loopback-only independent acceptance fixture; never deploy publicly.
export default defineNuxtConfig({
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
