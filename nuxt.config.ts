// https://nuxt.com/docs/api/configuration/nuxt-config
import { SESSION_MAX_AGE_SECONDS } from "./server/utils/sessionRefresh";
import { seoDefaults, siteUrl } from './app/config/seo'

const isVitest = process.env.VITEST === "true";

export default defineNuxtConfig({
  modules: [
    "@nuxt/eslint", // '@nuxt/ui',
    ...(isVitest ? [] : ['@nuxt/fonts', '@nuxtjs/seo']),
    "@nuxt/image",
    "@nuxt/ui",
    "@comark/nuxt",
    "@nuxthub/core",
    "nuxt-auth-utils",
    "nuxt-authorization",
    "@pinia/nuxt",
    "@nuxt/test-utils/module",
  ],

  // Enable Nuxt UI content components (e.g. UContentToc) without @nuxt/content
  ui: {
    content: true,
  },

  hub: {
    db: "sqlite",
    kv: true,
    cache: true,
    blob: true,
  },

  image: {
    providers: {
      blob: {
        provider: "~/providers/blob",
        options: {},
      },
    },
  },

  devtools: {
    enabled: true,
  },

  css: ["~/assets/css/main.css"],

  // Prerender disabled for D1: DB binding is not available at build time, so routes that
  // call the API (/, /api/search.json) would fail. They are server-rendered on demand in production.
  routeRules: {
    "/": { prerender: false },
    "/api/search.json": { prerender: false },
  },

  site: {
    url: siteUrl,
    name: seoDefaults.siteName,
    description: seoDefaults.description,
    defaultLocale: seoDefaults.locale
  },

  schemaOrg: {
    identity: {
      type: 'Organization',
      name: seoDefaults.siteName,
      url: siteUrl,
      logo: '/inky-chef.svg'
    }
  },

  robots: {
    disallow: [
      '/admin',
      '/login',
      '/recipes/new',
      '/recipes/*/edit',
      '/shopping-list',
      '/search',
      '/humphry',
      '/api'
    ]
  },

  sitemap: {
    exclude: [
      '/admin/**',
      '/login',
      '/recipes/new',
      '/recipes/**/edit',
      '/shopping-list',
      '/search',
      '/humphry',
      '/api/**'
    ],
    sources: ['/api/__sitemap__/urls']
  },

  runtimeConfig: {
    devAuth: process.env.NUXT_DEV_AUTH === "true",
    public: {
      devAuth: process.env.NUXT_DEV_AUTH === "true",
    },
    session: {
      maxAge: SESSION_MAX_AGE_SECONDS,
      password:
        process.env.NUXT_SESSION_PASSWORD ||
        "change-me-in-production-min-32-chars-long",
    },
    oauth: {
      github: {
        clientId: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
      },
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      },
    },
    spoonacular: {
      apiKey: process.env.SPOON_API_KEY,
    },
    adminGithubIds: process.env.ADMIN_GITHUB_IDS || "",
    adminGoogleIds: process.env.ADMIN_GOOGLE_IDS || "",
    /** Recipe scan: two-stage = vision OCR transcript + text model structure; legacy = vision JSON */
    extractionPipeline: process.env.NUXT_EXTRACTION_PIPELINE || "two-stage",
    extractionOcrModel:
      process.env.NUXT_EXTRACTION_OCR_MODEL ||
      "@cf/meta/llama-3.2-11b-vision-instruct",
    extractionStructureModel:
      process.env.NUXT_EXTRACTION_STRUCTURE_MODEL ||
      "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    /** Legacy pipeline only: one vision model that returns recipe JSON */
    extractionVisionModel:
      process.env.NUXT_EXTRACTION_VISION_MODEL ||
      "@cf/meta/llama-3.2-11b-vision-instruct",
    humphryModel:
      process.env.NUXT_HUMPHRY_MODEL ||
      "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    humphryMaxToolSteps: Number(process.env.NUXT_HUMPHRY_MAX_TOOL_STEPS || 8),
    // Cloudflare Pages secrets (NUXT_HUB_CLOUDFLARE_*) map into these at runtime.
    hubCloudflareAccountId: process.env.NUXT_HUB_CLOUDFLARE_ACCOUNT_ID || "",
    hubCloudflareApiToken: process.env.NUXT_HUB_CLOUDFLARE_API_TOKEN || "",
    hubCloudflareGatewayId: process.env.NUXT_HUB_CLOUDFLARE_GATEWAY_ID || "",
  },

  compatibilityDate: "2024-07-30",

  typescript: {
    strict: false,
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: "never",
        braceStyle: "1tbs",
      },
    },
  },

  fonts: {
    experimental: {
      processCSSVariables: true
    },
    families: [
      { name: 'Outfit', provider: 'google', weights: [400, 500], global: true },
      { name: 'Italiana', provider: 'google', weights: [400], global: true }
    ]
  },

  nitro: {
    experimental: {
      wasm: true,
    },
    // Ensure hub: imports are properly resolved
    esbuild: {
      options: {
        // Allow hub: protocol imports
        target: "esnext",
      },
    },
  },

  vite: {
    optimizeDeps: {
      include: ["@vue/devtools-core", "@vue/devtools-kit", "zod", "cropperjs"],
    },
  },
});
