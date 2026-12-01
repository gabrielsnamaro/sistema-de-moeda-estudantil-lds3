import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

export default function PreviewImagem({
  src,
  alt,
  emptyLabel = 'Imagem indisponível',
  errorLabel = 'Imagem indisponível',
  iconSize = 26,
}) {
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    setFalhou(false);
  }, [src]);

  if (!src || falhou) {
    return (
      <div className="vantagem-media-fallback">
        <ImageOff size={iconSize} />
        <span>{!src ? emptyLabel : errorLabel}</span>
      </div>
    );
  }

  return <img src={src} alt={alt} onError={() => setFalhou(true)} />;
}
