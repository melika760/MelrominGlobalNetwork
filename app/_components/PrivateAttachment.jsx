'use client';

import { useEffect, useState } from 'react';
import { downloadPrivateFile, validPrivateFile } from '@/app/_utils/private-files';

export default function PrivateAttachment({ path, scope, room, viewerId, alt, className, downloadLabel, downloadClassName }) {
  const allowedPath = validPrivateFile(path, scope, room);
  const key = allowedPath && viewerId ? viewerId + ':' + path : null;
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!key) return;
    let active = true;
    let objectURL;
    downloadPrivateFile(path, scope, room).then(file => {
      if (!active) return;
      objectURL = URL.createObjectURL(file);
      setResult({ key, url: objectURL, suffix: file.type.split('/')[1] });
    }).catch(() => {
      if (active) setResult({ key, url: null });
    });
    return () => {
      active = false;
      if (objectURL) URL.revokeObjectURL(objectURL);
    };
  }, [key, path, room, scope]);

  if (!path) return null;
  if (!allowedPath) return <p>Older attachment unavailable pending verification.</p>;
  if (!viewerId) return null;
  if (result?.key !== key) return <p role="status">Loading attachment…</p>;
  if (!result.url) return <p>Attachment unavailable for this account.</p>;
  return <>
    {downloadLabel && <a href={result.url} className={downloadClassName} download={'freight-contract.'+result.suffix}>{downloadLabel}</a>}
    {/* next/image cannot perform an authenticated Firebase request; the Blob is local. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={result.url} alt={alt} className={className} />
  </>;
}
