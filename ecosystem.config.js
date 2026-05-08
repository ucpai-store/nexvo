module.exports = {
  apps: [
    {
      name: 'nexvo',
      script: '.next/standalone/server.js',
      cwd: '/home/nexvo/nexvo',
      env_file: '/home/nexvo/nexvo/.env',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        HOSTNAME: '0.0.0.0',
      },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      error_file: '/home/nexvo/nexvo/logs/error.log',
      out_file: '/home/nexvo/nexvo/logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      max_restarts: 10,
      restart_delay: 3000,
    },
  ],
};
