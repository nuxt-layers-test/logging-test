import {defineConfig} from '@playwright/test'
export default defineConfig({
 testDir:'./tests/browser',
 fullyParallel:false,
 workers:1,
 retries:0,
 reporter:'list',
 use:{baseURL:'http://127.0.0.1:3107',browserName:'chromium',timezoneId:'Europe/London',trace:'retain-on-failure',screenshot:'only-on-failure'},
 projects:[
  {name:'light',use:{colorScheme:'light',extraHTTPHeaders:{'x-logging-fixture-reader':'light'}}},
  {name:'dark',use:{colorScheme:'dark',extraHTTPHeaders:{'x-logging-fixture-reader':'dark'}}},
 ]
})
