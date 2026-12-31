#import "ReactStarter.h"

/// As declared by RCTRootViewFactory.
@protocol HostStarting <NSObject>
- (void)initializeReactHostWithLaunchOptions:(nullable NSDictionary *)launchOptions
                         bundleConfiguration:(NSObject *)bundleConfiguration
                        devMenuConfiguration:(nullable NSObject *)devMenuConfiguration;
@end

@implementation ReactStarter

+ (void)startWithViews:(NSObject *)rootViewFactory bundle:(NSObject *)bundleConfiguration
{
  [(id<HostStarting>)rootViewFactory initializeReactHostWithLaunchOptions:nil
                                                      bundleConfiguration:bundleConfiguration
                                                     devMenuConfiguration:nil];
}

@end
