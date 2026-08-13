const { withAndroidManifest, withAppBuildGradle } = require('@expo/config-plugins');

const withWhatsAppStickers = (config) => {
  // 1. Modify AndroidManifest.xml
  config = withAndroidManifest(config, async (config) => {
    const androidManifest = config.modResults;
    const mainApplication = androidManifest.manifest.application[0];
    
    // Add the provider required for WhatsApp Stickers
    if (!mainApplication.provider) {
      mainApplication.provider = [];
    }

    const providerExists = mainApplication.provider.some(
      (p) => p.$['android:name'] === 'com.whatsapp_stickers.StickerContentProvider'
    );

    if (!providerExists) {
      const packageName = androidManifest.manifest.$['package'];
      // Depending on Expo version, package name might be in namespace, but usually applicationId suffices.
      const authority = packageName ? `${packageName}.stickercontentprovider` : `${config.android.package}.stickercontentprovider`;
      
      mainApplication.provider.push({
        $: {
          'android:name': 'com.whatsapp_stickers.StickerContentProvider',
          'android:authorities': authority,
          'android:exported': 'true',
          'android:readPermission': 'com.whatsapp.sticker.READ'
        }
      });
    }

    return config;
  });

  // 2. Modify app/build.gradle
  config = withAppBuildGradle(config, (config) => {
    let buildGradle = config.modResults.contents;
    
    // Add aaptOptions { noCompress "webp" } if not exists
    if (!buildGradle.includes('aaptOptions {')) {
      buildGradle = buildGradle.replace(
        'defaultConfig {',
        'aaptOptions {\n        noCompress "webp"\n    }\n    defaultConfig {'
      );
    } else if (!buildGradle.includes('noCompress "webp"')) {
      buildGradle = buildGradle.replace(
        'aaptOptions {',
        'aaptOptions {\n        noCompress "webp"'
      );
    }

    // Add buildConfigField for CONTENT_PROVIDER_AUTHORITY
    if (!buildGradle.includes('CONTENT_PROVIDER_AUTHORITY')) {
      buildGradle = buildGradle.replace(
        'defaultConfig {',
        'defaultConfig {\n        def contentProviderAuthority = applicationId + ".stickercontentprovider"\n        manifestPlaceholders = [contentProviderAuthority: contentProviderAuthority]\n        buildConfigField("String", "CONTENT_PROVIDER_AUTHORITY", "\\"${contentProviderAuthority}\\"")\n'
      );
    }

    config.modResults.contents = buildGradle;
    return config;
  });

  return config;
};

module.exports = withWhatsAppStickers;
