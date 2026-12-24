module.exports = {
  apps: [
    {
      name: 'icaur-studio-3d',
      script: 'dist-server/index.js',
      cwd: __dirname + '/..',
      // Chạy Cluster 2 worker tận dụng đa nhân VPS (có thể tăng qua biến PM2_INSTANCES)
      instances: Number(process.env.PM2_INSTANCES || 2),
      exec_mode: 'cluster',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      kill_timeout: 8000,
      listen_timeout: 10000,
      env: {
        NODE_ENV: 'production',
        PORT: 3001,
      },
    },
  ],
};
