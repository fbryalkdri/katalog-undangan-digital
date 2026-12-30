import assert from 'node:assert/strict';
import test from 'node:test';
import { laravelDiagnostics } from '../e2e/laravel-diagnostics.js';

test('retains the exception type and code location without including logged values', () => {
  const projectDirectory = '/workspace/contoh';
  const log = [
    '[2026-12-04 10:00:00] testing.INFO: Session started for private@example.test',
    '[2026-12-04 10:00:01] testing.ERROR: Database returned private@example.test {"userId":7,"exception":"[object] (Illuminate\\\\Database\\\\QueryException(code: 1): message at /workspace/contoh/vendor/laravel/example.php:11)"}',
    '[stacktrace]',
    "#0 /workspace/contoh/app/Services/Checkout.php(42): save('test-private-token')",
    '#1 /tmp/private-customer-file.php(10): save()',
  ].join('\n');

  assert.equal(
    laravelDiagnostics(log, projectDirectory),
    '[2026-12-04 10:00:01] ERROR Illuminate\\Database\\QueryException\n  app/Services/Checkout.php:42',
  );
});

test('reports the level and timestamp of an error without exception metadata', () => {
  assert.equal(
    laravelDiagnostics('[2026-12-04 10:00:01] testing.ERROR: token=test-private-token', '/workspace/contoh'),
    '[2026-12-04 10:00:01] ERROR Laravel',
  );
});
