// Must run before the router reads the address, so the Trello token never stays in it.
import './src/trello/finishConnecting';
import 'expo-router/entry';

import { listenForRefresh } from './src/trello/background';

listenForRefresh();
