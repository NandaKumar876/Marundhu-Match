import {defineConfig} from "@playwright/test";
export default defineConfig({
 testDir:"./tests",testMatch:"training.spec.mjs",workers:1,
 outputDir:"node_modules/.cache/playwright",
 webServer:process.env.TEST_ORIGIN?undefined:{
  command:"node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 -p 3911",
  url:"http://127.0.0.1:3911",reuseExistingServer:false,
  env:{PILOT_MODE:"off",NEXT_PUBLIC_SUPABASE_URL:"",NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"",GEMINI_API_KEY:"",ELEVENLABS_API_KEY:""}
 }
})
