# Casa Planner — despliegue en Cloudflare (con login y datos en la nube)

Este proyecto tiene dos partes, pero se despliegan juntas como **un solo proyecto de Cloudflare Pages**:

- `index.html` → tu app (front-end), modificada para pedir usuario/contraseña y guardar los
  datos en la nube en vez de solo en el navegador.
- `functions/` → el "backend": 3 endpoints muy pequeños (registro, login, guardar/leer datos)
  que corren como **Cloudflare Pages Functions** (código serverless, gratis, mismo dominio que
  tu web, así que no hay problemas de CORS).
- Los datos se guardan en **Workers KV**, un almacén clave-valor gratuito de Cloudflare.

Todo cabe de sobra en el **plan gratuito** de Cloudflare para un uso personal/pocos usuarios.

---

## 0. Qué vas a tener al final

- Una URL pública tipo `https://casa-planner.pages.dev` (o tu propio dominio si quieres).
- Una pantalla de login/registro antes de entrar a la app.
- Tus proyectos guardados en la nube: entras desde el móvil, el ordenador, donde sea, con el
  mismo usuario, y ves lo mismo.
- Sigue funcionando una copia local en el navegador como caché (por si un día no hay internet
  al abrir la app, no te encuentras la pantalla en blanco).

---

## 1. Crear cuenta en Cloudflare

Si no la tienes: [dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up) — es gratis,
no pide tarjeta para esto.

---

## 2. Subir el proyecto a un repositorio de GitHub (recomendado)

Cloudflare Pages funciona mejor conectado a un repo de Git: cada vez que hagas un cambio y
subas (`git push`), se despliega solo. Si no quieres usar Git, al final de este documento
tienes la alternativa de subir los archivos a mano.

1. Crea un repositorio nuevo en GitHub (puede ser privado), por ejemplo `casa-planner`.
2. Sube estos archivos tal cual los tienes (mantén la carpeta `functions/` con su estructura):

```
casa-planner/
├── index.html
└── functions/
    ├── _auth.js
    └── api/
        ├── register.js
        ├── login.js
        └── data.js
```

Ejemplo de comandos, desde la carpeta del proyecto:
```bash
git init
git add .
git commit -m "Casa Planner con login y datos en la nube"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/casa-planner.git
git push -u origin main
```

---

## 3. Crear los dos espacios de nombres KV (donde se guardan los datos)

En el panel de Cloudflare:

1. Ve a **Workers & Pages** (menú lateral) → pestaña **KV** (o "Storage & Databases → KV").
2. **Create a namespace** → nómbralo `casa-planner-users` → crear.
3. Repite: **Create a namespace** → nómbralo `casa-planner-data` → crear.

Apunta que existen; los vas a "enchufar" al proyecto en el paso 5.

---

## 4. Crear el proyecto de Pages y desplegarlo

1. En **Workers & Pages** → **Create application** → pestaña **Pages** → **Connect to Git**.
2. Elige el repositorio `casa-planner` que subiste.
3. En la configuración de build:
   - **Framework preset:** None
   - **Build command:** (déjalo vacío)
   - **Build output directory:** `/` (la raíz)
4. **Save and Deploy**. En un minuto tendrás tu URL `https://casa-planner-xxxx.pages.dev`.

De momento la app cargará pero el login fallará, porque faltan los "enchufes" (bindings) a KV
y el secreto para firmar las sesiones. Eso es el siguiente paso.

---

## 5. Conectar los espacios KV y el secreto al proyecto

1. Entra en tu proyecto de Pages → **Settings** → **Bindings**.
2. **Add** → **KV namespace**:
   - Variable name: `USERS` → namespace: `casa-planner-users`
3. **Add** → **KV namespace** otra vez:
   - Variable name: `APPDATA` → namespace: `casa-planner-data`
4. **Add** → **Variable and Secrets** (o "Environment variable"):
   - Name: `JWT_SECRET`
   - Marca la opción de **Secret / Encrypt** (para que no se vea en texto plano)
   - Valor: una cadena larga y aleatoria — por ejemplo, genera una así en tu ordenador:
     ```bash
     openssl rand -hex 32
     ```
     y pega el resultado como valor.
5. Guarda. Cloudflare te pedirá **volver a desplegar** (Redeploy) para que los bindings surtan
   efecto — hazlo (Deployments → los tres puntos del último deploy → Retry/Redeploy, o simplemente
   haz un nuevo `git push`, aunque sea vacío).

---

## 6. Probarlo

1. Abre tu URL `https://casa-planner-xxxx.pages.dev`.
2. Te debería salir la pantalla de **Crear cuenta**. Regístrate con un usuario y contraseña
   (mínimo 6 caracteres).
3. Prueba a crear un proyecto, cerrar sesión (botón en la barra lateral) y volver a entrar con
   el mismo usuario: tus datos deberían seguir ahí.
4. Pruébalo también desde el móvil con la misma URL y el mismo usuario/contraseña.

---

## 7. (Opcional) Dominio propio

Si tienes un dominio en Cloudflare, en tu proyecto de Pages → **Custom domains** → añade el
tuyo (p.ej. `casa.tudominio.com`). Gratis, con HTTPS automático.

---

## Notas importantes

- **Contraseñas:** nunca se guardan en texto plano. Se guarda un hash PBKDF2 con sal, generado
  con la Web Crypto API nativa del propio Cloudflare Worker (sin librerías externas).
- **Sesión:** al iniciar sesión se genera un token firmado (parecido a un JWT) válido 30 días,
  guardado en el `localStorage` del navegador. Si lo borras, tendrás que volver a iniciar sesión
  (tus datos siguen a salvo en la nube).
- **Fotos:** las fotos de los proyectos se guardan dentro del mismo bloque de datos (como antes,
  en base64). El límite de tamaño por "valor" en Workers KV es de 25 MB, de sobra para un uso
  normal, pero si algún día metes muchísimas fotos de alta resolución podría notarse. Si eso
  pasa algún día, se podría migrar las fotos a Cloudflare R2 (almacenamiento de archivos), pero
  no hace falta por ahora.
- **Límites del plan gratuito de KV:** 100.000 lecturas/día y 1.000 escrituras/día. La app
  agrupa los guardados (espera ~1,2 segundos tras el último cambio antes de sincronizar), así
  que en uso normal no deberías acercarte a ese límite ni de lejos.
- **Un solo usuario por cuenta:** cada usuario tiene sus propios proyectos, no se comparten
  entre cuentas. Si en el futuro quieres que varias personas vean el mismo proyecto, hay que
  añadir esa función aparte (avísame).
- **Multi-dispositivo simultáneo:** si abres la app en dos sitios a la vez y editas en ambos,
  gana el último que guarde (no se "mezclan" los cambios). Para un uso normal (un dispositivo
  cada vez) no es un problema.

---

## Alternativa sin Git: subir los archivos a mano

En el paso 4, en vez de "Connect to Git", elige **Upload assets** / **Direct upload** y arrastra
la carpeta del proyecto completa (con `index.html` y `functions/`). Funciona igual, pero cada
vez que quieras actualizar la app tendrás que volver a subir los archivos a mano en vez de hacer
`git push`.
