'use client';

import dynamic from 'next/dynamic';

/* three.js, müzik ve video kodlayıcı yalnız stüdyo açılınca iner. */
const VideoLazy = dynamic(() => import('./VideoStudyosu'), { ssr: false });
export default VideoLazy;
