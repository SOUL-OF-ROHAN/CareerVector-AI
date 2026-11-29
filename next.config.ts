import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['node:sqlite'],
  turbopack: {
    root: path.resolve(import.meta.dirname),
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
