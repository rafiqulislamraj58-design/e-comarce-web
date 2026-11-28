import ImageKit from "imagekit";
import { env, isImageKitConfigured } from "./env.js";

export const imagekit = isImageKitConfigured
  ? new ImageKit({
      publicKey: env.IMAGEKIT_PUBLIC_KEY,
      privateKey: env.IMAGEKIT_PRIVATE_KEY,
      urlEndpoint: env.IMAGEKIT_URL_ENDPOINT,
    })
  : null;
