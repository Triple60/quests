#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

/// Starts React Native without a window. In release builds React Native has no developer menu settings and passes nil
/// for them, which its own header doesn't admit to, so Swift can't make this call.
@interface ReactStarter : NSObject
+ (void)startWithViews:(NSObject *)rootViewFactory bundle:(NSObject *)bundleConfiguration;
@end

NS_ASSUME_NONNULL_END
