module.exports = {
  apps: [{
    name: 'maolauncher-tps-api',
    script: './server.js',
    cwd: __dirname,
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    watch: false,
    max_memory_restart: '100M',
    env: {
      NODE_ENV: 'production',
      HOST: '127.0.0.1',
      PORT: '3017',
      TPS_API_TOKEN: process.env.TPS_API_TOKEN || ''
    }
  }]
};
