import 'package:flutter/material.dart';
import 'data/nexus_api.dart';
import 'screens/nexus_app.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(NexusApp(api: NexusApi()));
}
