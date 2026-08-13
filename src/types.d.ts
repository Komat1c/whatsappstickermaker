declare module 'react-native-wa-stickers-animated' {
    const RNWhatsAppStickers: {
        isWhatsAppAvailable(): Promise<boolean>;
        addStickerPack(pack: any): Promise<void>;
    };
    export default RNWhatsAppStickers;
}
