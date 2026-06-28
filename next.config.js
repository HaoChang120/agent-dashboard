/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: false,
  webpack: (config) => {
    config.externals = [...(config.externals || []), { 'node-pty': 'commonjs node-pty' }];
    return config;
  },
};
