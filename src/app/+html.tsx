import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import { ReactNode } from 'react';

/** The page around the app on web. Runs only while the site is being built. */
export default function Html({ children }: { children: ReactNode }) {
  // The scripts and styles that start the app. Without these the page never gets past its backdrop.
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>Quests</title>
        <meta name="apple-mobile-web-app-title" content="Quests" />
        <meta name="application-name" content="Quests" />
        <meta name="theme-color" content="#1F5661" />
        <ScrollViewStyleReset />
        <style>{'* { scrollbar-width: thin; scrollbar-color: rgba(222, 235, 226, 0.35) transparent; }'}</style>
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
