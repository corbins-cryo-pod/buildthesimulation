import config from '../../astro.config.mjs';

// Keep the old numerical and graphics regressions runnable without publishing
// a route or loading the retired UI in the Vision Laboratory.
export default {
  ...config,
  integrations: [...config.integrations, {
    name: 'retina-array-test-fixture',
    hooks: {
      'astro:config:setup'({ injectRoute }) {
        injectRoute({
          pattern: '/__test/retina-array/',
          entrypoint: './tests/helpers/RetinaArrayFixture.astro',
        });
      },
    },
  }],
};
