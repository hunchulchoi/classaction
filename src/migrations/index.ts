import * as migration_20261006_064647 from './20261006_064647';
import * as migration_20261006_084906 from './20261006_084906';

export const migrations = [
  {
    up: migration_20261006_064647.up,
    down: migration_20261006_064647.down,
    name: '20261006_064647',
  },
  {
    up: migration_20261006_084906.up,
    down: migration_20261006_084906.down,
    name: '20261006_084906'
  },
];
