/** @type {DetoxConfig} */
module.exports = {
  testRunner: {
    args: {
      maxWorkers: 1,
      testTimeout: 300000,
    },
    jest: {
      setupFilesAfterEnv: ['<rootDir>/tests/e2e/config/detox.setup.js'],
    },
  },
  apps: {
    'ios.debug': {
      type: 'ios.app',
      build: 'xcodebuild -workspace ios/ValveInventoryMobile.xcworkspace -scheme ValveInventoryMobile -configuration Debug -sdk iphonesimulator -derivedDataPath ios/build',
      binaryPath: 'ios/build/Build/Products/Debug-iphonesimulator/ValveInventoryMobile.app',
    },
    'ios.release': {
      type: 'ios.app',
      build: 'xcodebuild -workspace ios/ValveInventoryMobile.xcworkspace -scheme ValveInventoryMobile -configuration Release -sdk iphonesimulator -derivedDataPath ios/build',
      binaryPath: 'ios/build/Build/Products/Release-iphonesimulator/ValveInventoryMobile.app',
    },
    'android.debug': {
      type: 'android.apk',
      build: 'cd android && ./gradlew assembleDebug',
      binaryPath: 'android/app/build/outputs/apk/debug/app-debug.apk',
    },
    'android.release': {
      type: 'android.apk',
      build: 'cd android && ./gradlew assembleRelease',
      binaryPath: 'android/app/build/outputs/apk/release/app-release.apk',
    },
  },
  devices: {
    simulator: {
      type: 'ios.simulator',
      device: {
        type: 'iPhone 14',
      },
    },
    'android.emu': {
      type: 'android.emulator',
      device: {
        avdName: 'Pixel_4_API_30',
      },
    },
  },
  configurations: {
    'ios.sim.debug': {
      device: 'simulator',
      app: 'ios.debug',
    },
    'ios.sim.release': {
      device: 'simulator',
      app: 'ios.release',
    },
    'android.emu.debug': {
      device: 'android.emu',
      app: 'android.debug',
      // Build before test
      artifactsLocation: './test-results/e2e/android-debug',
    },
    'android.emu.release': {
      device: 'android.emu',
      app: 'android.release',
      artifactsLocation: './test-results/e2e/android-release',
    },
  },
};