import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { getCloudinaryUrl, getCloudinarySrcSet, isImageElementCached } from '../../utils/cloudinaryImage';

/**
 * Transforms a Cloudinary URL to add optimization flags (f_auto, q_auto, width, c_limit, e_sharpen).
 * Delegates to utils/cloudinaryImage.js.
 */
export const getOptimizedCloudinaryUrl = (url, targetWidth = 800) => {
  return getCloudinaryUrl(url, targetWidth);
};

/**
 * OptimizedImage Component
 * 
 * Features:
 * - Immediate skeleton/placeholder display (no empty white area)
 * - Cloudinary responsive & format optimization (f_auto, q_auto, w_X, c_limit)
 * - Smooth 250ms opacity fade-in on load
 * - Layout shift prevention by matching container aspect ratio & dimensions
 * - Native lazy loading & async decoding for below-the-fold images
 * - Reliable fallback state on error
 */
const OptimizedImage = ({ 
  src, 
  alt, 
  className = '', 
  priority = false, 
  width,
  height,
  targetWidth = 800,
  objectFit = 'cover',
  aspectRatio,
  containerBg = 'bg-[#E8E8E8]',
  style = {},
  ...props 
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(false);
  const imgRef = useRef(null);

  // Compute optimized Cloudinary URL and responsive srcSet
  const optimizedSrc = useMemo(() => {
    return getOptimizedCloudinaryUrl(src, targetWidth);
  }, [src, targetWidth]);

  const srcSet = useMemo(() => {
    if (error || !src) return undefined;
    const widths = targetWidth <= 400 ? [200, 400] : [400, 800, 1200];
    return getCloudinarySrcSet(src, widths);
  }, [src, targetWidth, error]);

  // Sync load state whenever src changes
  useEffect(() => {
    if (!optimizedSrc) return;

    // If the browser already has this image in cache, mark it loaded immediately
    if (isImageElementCached(imgRef.current)) {
      setIsLoaded(true);
      setError(false);
      return;
    }

    // Otherwise reset so the shimmer shows while the image fetches
    setIsLoaded(false);
    setError(false);
  }, [optimizedSrc]);

  const handleLoad = useCallback(() => {
    setIsLoaded(true);
  }, []);

  const handleError = useCallback(() => {
    setError(true);
    setIsLoaded(true); // stop skeleton state
  }, []);

  // SVG Fallback for broken images
  const fallbackSrc = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJub25lIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZTVlN2ViIiAvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOWNhM2FmIiBmb250LXNpemU9IjEyIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiI+SW1hZ2UgVW5hdmFpbGFibGU8L3RleHQ+PC9zdmc+';

  const containerStyle = {
    width: width || undefined,
    height: height || undefined,
    aspectRatio: aspectRatio || undefined,
    ...style,
  };

  return (
    <div 
      className={`relative overflow-hidden w-full h-full ${containerBg}`} 
      style={containerStyle}
    >
      {/* Skeleton Shimmer Placeholder (visible until image loads) */}
      {!isLoaded && !error && (
        <div 
          className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-shimmer pointer-events-none z-0" 
          aria-hidden="true"
        />
      )}

      {/* Main Image */}
      <img
        ref={imgRef}
        src={error ? fallbackSrc : (optimizedSrc || fallbackSrc)}
        srcSet={srcSet}
        sizes={srcSet ? (props.sizes || '(max-width: 768px) 100vw, 800px') : undefined}
        alt={alt || 'Product image'}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={handleLoad}
        onError={handleError}
        className={`w-full h-full block transition-opacity duration-300 ease-in-out ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
        style={{ objectFit }}
        {...props}
      />
    </div>
  );
};

export default OptimizedImage;

