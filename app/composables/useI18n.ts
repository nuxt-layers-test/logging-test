// Test-only English catalogue adapter, not production internationalisation acceptance.
import messages from '@nuxt-layers/logging/messages/en-GB'
export function useI18n(){
 return {t(key:string){return (messages.logging as Record<string,string>)[key.replace(/^logging\./,'')]??key}}
}
