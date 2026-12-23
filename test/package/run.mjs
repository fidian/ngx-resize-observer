// Packs the built library, installs the tarball, compiles an app against the
// published typings and renders it on the server, where there is no observer.
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

const run = (command, ...args) =>
    execFileSync(command, args, { stdio: 'inherit' });

run('npm', 'pack', './dist/ngx-resize-observer', '--pack-destination', 'dist');

const version = JSON.parse(
    execFileSync('npm', ['pkg', 'get', 'version'], {
        cwd: 'dist/ngx-resize-observer',
        encoding: 'utf8',
    })
);
const tarball = readdirSync('dist').find(
    name => name === `ngx-resize-observer-${version}.tgz`
);

run('npm', 'install', '--no-save', '--no-audit', `./dist/${tarball}`);
run('npx', 'ngc', '-p', 'test/package/tsconfig.json');
run('node', 'dist/package-test/main.js');
