module.exports = {
  apps: [
    {
      name: 'micaucho-api',
      script: 'backend/src/server.js',
      cwd: '/var/www/cauchera',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      out_file: '/var/log/micaucho/out.log',
      error_file: '/var/log/micaucho/error.log',
      merge_logs: true,
      time: true,
    },
  ],
};
