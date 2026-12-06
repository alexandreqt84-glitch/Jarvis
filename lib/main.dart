import 'dart:convert';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:speech_to_text/speech_to_text.dart';

const sysPrompt =
    "Tu es J.A.R.V.I.S, assistant personnel IA, calme, poli et légèrement ironique, "
    "style majordome britannique. Tu vouvoies l'utilisateur et l'appelles « monsieur ». "
    "Réponds en français, en 1 à 3 phrases courtes, sans markdown, "
    "car ta réponse est lue à voix haute.";

void main() => runApp(const JarvisApp());

class JarvisApp extends StatelessWidget {
  const JarvisApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        debugShowCheckedModeBanner: false,
        title: 'J.A.R.V.I.S',
        theme: ThemeData.dark(useMaterial3: true)
            .copyWith(scaffoldBackgroundColor: const Color(0xFF020B14)),
        home: const Home(),
      );
}

class Home extends StatefulWidget {
  const Home({super.key});
  @override
  State<Home> createState() => _HomeState();
}

class _HomeState extends State<Home> with SingleTickerProviderStateMixin {
  final stt = SpeechToText();
  final tts = FlutterTts();
  final input = TextEditingController();
  late final AnimationController anim =
      AnimationController(vsync: this, duration: const Duration(seconds: 6))
        ..repeat();
  final List<Map<String, String>> history = [];
  String status = 'EN VEILLE';
  String shown = 'À votre service, monsieur.';
  String apiKey = '';
  bool active = false;
  bool sttReady = false;
  bool listening = false;
  String heard = '';

  @override
  void initState() {
    super.initState();
    SharedPreferences.getInstance()
        .then((p) => setState(() => apiKey = p.getString('key') ?? ''));
    tts.setLanguage('fr-FR');
    tts.setPitch(0.7);
    tts.setSpeechRate(0.45);
    tts.setCompletionHandler(() => setState(() {
          active = false;
          status = 'EN VEILLE';
        }));
  }

  Future<void> listen() async {
    await tts.stop();
    await stt.cancel();
    if (!sttReady) {
      sttReady = await stt.initialize(
        onError: (e) {
          listening = false;
          sttReady = false;
          if (mounted) {
            setState(() {
              active = false;
              status = 'ERREUR : ${e.errorMsg}';
            });
          }
        },
        onStatus: (s) {
          if ((s == 'done' || s == 'notListening') && listening) {
            listening = false;
            if (heard.trim().isEmpty) {
              setState(() {
                active = false;
                status = 'RIEN ENTENDU';
              });
            } else {
              ask(heard);
            }
          }
        },
      );
    }
    if (!sttReady) {
      setState(() => status = 'MICRO INDISPONIBLE');
      return;
    }
    await Future.delayed(const Duration(milliseconds: 500));
    heard = '';
    listening = true;
    setState(() {
      active = true;
      status = "J'ÉCOUTE...";
    });
    await stt.listen(
      localeId: 'fr_FR',
      listenFor: const Duration(seconds: 30),
      pauseFor: const Duration(seconds: 3),
      onResult: (r) {
        heard = r.recognizedWords;
        setState(() => shown = heard);
      },
    );
  }

  void send() {
    final t = input.text.trim();
    input.clear();
    FocusScope.of(context).unfocus();
    if (t.isNotEmpty) ask(t);
  }

  Future<void> ask(String q) async {
    if (q.trim().isEmpty) {
      setState(() {
        active = false;
        status = 'EN VEILLE';
      });
      return;
    }
    if (apiKey.isEmpty) {
      setState(() {
        active = false;
        status = 'EN VEILLE';
        shown = 'Veuillez saisir votre clé API dans les réglages, monsieur.';
      });
      return;
    }
    setState(() {
      status = 'RÉFLEXION...';
      shown = q;
    });
    history.add({'role': 'user', 'content': q});
    var msgs = history.length > 20
        ? history.sublist(history.length - 20)
        : List<Map<String, String>>.from(history);
    if (msgs.first['role'] == 'assistant') msgs = msgs.sublist(1);
    String answer;
    try {
      final r = await http.post(
        Uri.parse('https://api.anthropic.com/v1/messages'),
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: jsonEncode({
          'model': 'claude-sonnet-5-5',
          'max_tokens': 400,
          'system': sysPrompt,
          'messages': msgs,
        }),
      );
      final d = jsonDecode(utf8.decode(r.bodyBytes));
      answer = r.statusCode == 200
          ? (d['content'] as List).map((e) => e['text'] ?? '').join()
          : 'Erreur ${r.statusCode}, monsieur. Vérifiez votre clé.';
    } catch (e) {
      answer = 'Connexion impossible, monsieur.';
    }
    history.add({'role': 'assistant', 'content': answer});
    setState(() {
      shown = answer;
      status = 'JE PARLE';
    });
    await tts.speak(answer);
  }

  void settings() {
    final c = TextEditingController(text: apiKey);
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Clé API Anthropic'),
        content: TextField(
            controller: c,
            obscureText: true,
            decoration: const InputDecoration(hintText: 'sk-ant-...')),
        actions: [
          TextButton(
            onPressed: () async {
              final p = await SharedPreferences.getInstance();
              await p.setString('key', c.text.trim());
              setState(() => apiKey = c.text.trim());
              if (mounted) Navigator.pop(context);
            },
            child: const Text('Enregistrer'),
          )
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    const cyan = Color(0xFF00E5FF);
    const border = OutlineInputBorder(
        borderRadius: BorderRadius.all(Radius.circular(24)),
        borderSide: BorderSide(color: Color(0x6600E5FF)));
    return Scaffold(
      body: SafeArea(
        child: Column(children: [
          Align(
            alignment: Alignment.centerRight,
            child: IconButton(
                onPressed: settings,
                icon: const Icon(Icons.settings, color: cyan)),
          ),
          const Text('J.A.R.V.I.S',
              style: TextStyle(
                  color: cyan,
                  fontSize: 28,
                  letterSpacing: 10,
                  fontWeight: FontWeight.w300)),
          Expanded(
            child: GestureDetector(
              onTap: listen,
              child: AnimatedBuilder(
                animation: anim,
                builder: (_, __) => CustomPaint(
                    size: Size.infinite, painter: Orb(anim.value, active)),
              ),
            ),
          ),
          Text(status,
              style:
                  const TextStyle(color: cyan, letterSpacing: 4, fontSize: 12)),
          SizedBox(
            height: 110,
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Text(shown,
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 16, color: Colors.white70)),
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: TextField(
              controller: input,
              style: const TextStyle(color: Colors.white),
              decoration: InputDecoration(
                hintText: 'Ou écrivez ici (micro du clavier)',
                hintStyle: const TextStyle(color: Colors.white30),
                suffixIcon: IconButton(
                    icon: const Icon(Icons.send, color: cyan), onPressed: send),
                enabledBorder: border,
                focusedBorder: border,
              ),
              onSubmitted: (_) => send(),
            ),
          ),
          const SizedBox(height: 12),
        ]),
      ),
    );
  }
}

class Orb extends CustomPainter {
  final double t;
  final bool active;
  Orb(this.t, this.active);

  @override
  void paint(Canvas c, Size s) {
    final o = s.center(Offset.zero);
    final r = math.min(s.width, s.height) / 2;
    final pulse = 0.55 + 0.05 * math.sin(t * 2 * math.pi * (active ? 6 : 3));
    final glow = Paint()
      ..shader = RadialGradient(colors: [
        const Color(0xFF00E5FF).withOpacity(active ? 0.9 : 0.5),
        Colors.transparent
      ]).createShader(Rect.fromCircle(center: o, radius: r));
    c.drawCircle(o, r * pulse, glow);
    for (var i = 0; i < 3; i++) {
      final p = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.5 - i * 0.6
        ..color = const Color(0xFF00E5FF).withOpacity(0.8 - i * 0.2);
      final dir = i.isEven ? 1 : -1;
      c.drawArc(Rect.fromCircle(center: o, radius: r * (0.6 + i * 0.13)),
          t * 2 * math.pi * dir + i, math.pi * 1.3, false, p);
    }
  }

  @override
  bool shouldRepaint(Orb old) => true;
}
