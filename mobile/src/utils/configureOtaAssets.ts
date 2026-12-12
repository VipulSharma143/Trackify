import { Image, Platform, type ImageResolvedAssetSource } from 'react-native';

export type AssetSourceResolverLike = {
  isLoadedFromServer?: () => boolean;
  isLoadedFromFileSystem?: () => boolean;
  resourceIdentifierWithoutScale?: () => ImageResolvedAssetSource;
};

type CustomSourceTransformer = (
  resolver: AssetSourceResolverLike,
) => ImageResolvedAssetSource | null | undefined;

type ResolveAssetSourceApi = typeof Image.resolveAssetSource & {
  addCustomSourceTransformer?: (transformer: CustomSourceTransformer) => void;
};

let configured = false;

/**
 * Resolves bundled static assets (`require('./logo.png')`, navigation icons,
 * status icons) from the APK's compiled `res/drawable-*` resources whenever an
 * Android OTA JS bundle executes from `file://` local storage.
 */
export function resolveAndroidOtaAsset(
  resolver: AssetSourceResolverLike,
): ImageResolvedAssetSource | null {
  if (Platform.OS !== 'android') {
    return null;
  }
  try {
    if (
      resolver.isLoadedFromFileSystem?.() &&
      !resolver.isLoadedFromServer?.() &&
      typeof resolver.resourceIdentifierWithoutScale === 'function'
    ) {
      return resolver.resourceIdentifierWithoutScale();
    }
  } catch {
    return null;
  }
  return null;
}

export function configureOtaAndroidAssets(): void {
  if (configured || Platform.OS !== 'android') {
    return;
  }
  const resolverApi = Image.resolveAssetSource as
    | ResolveAssetSourceApi
    | undefined;
  if (typeof resolverApi?.addCustomSourceTransformer === 'function') {
    resolverApi.addCustomSourceTransformer(resolveAndroidOtaAsset);
    configured = true;
  }
}
