// //evento que escucha al service worker, cuando se instala el service worker, se ejecuta la funcion que esta dentro del addEventListener, se cachea en el mismo evento, se abre la cache llamada static, y se agregan los archivos que se quieren cachear, en este caso el index.html, el css, el js y las imagenes, ademas de las fuentes de google y material design lite.
// self.addEventListener("install", function (event) {
//   console.log("[Service Worker] Installing Service Worker ...", event);
//   event.waitUntil(
//     caches.open("static").then(function (cache) {
//       console.log("[Service Worker] Precaching App Shell");
//       return cache.addAll([
//         //ES EL PRECAUCHEO, METE LAS RUTAS O PETICIONENS, TODAS ESAS RUTAS SON LAS LLAVES Y EL RESULTADO EL VALOR
//         "/",
//         "/index.html",
//         // "/src/js/feed.js",
//         "/src/js/app.js",
//         '/src/js/material.min.js',
//         "/src/css/app.css",
//         "/src/css/feed.css",
//         "/src/js/feed.js",
//         "/src/images/main-image.jpg",
//         "https://fonts.googleapis.com/css?family=Roboto:400,700",
//         "https://fonts.googleapis.com/icon?family=Material+Icons",
//         "https://cdnjs.cloudflare.com/ajax/libs/material-design-lite/1.3.0/material.indigo-pink.min.css",
//       ]);
//     }),
//   );
// });

// self.addEventListener("activate", function (event) {
//   console.log("[Service Worker] Activating Service Worker ....", event);
//   return self.clients.claim();
// });
// self.addEventListener("fetch", function (event) {
//   //cuando se hace una peticion a la aplicacion, se ejecuta la funcion que esta dentro del addEventListener, se responde con lo que se encuentra en la cache, si no se encuentra en la cache, se hace una peticion a la red, se manda la info si esta en la cache, si no se encuentra en la cache, se hace una peticion a la red, y se devuelve la respuesta de la red
//   event.respondWith(
//     caches.match(event.request).then(function (response) {
//       if (response) {
//         return response;
//       } else {
//         return fetch(event.request)
//           .then(function (res) {
//             return caches.open("dynamic").then(function (cache) {
//               cache.put(event.request.url, res.clone());
//               return res;
//             });
//           }) //;
//           .catch(function (err) {});
//       }
//     }),
//   );
// });

importScripts("src/js/idb.js");
importScripts("src/js/utility.js");

var CACHE_STATIC_NAME = "static-v7";
var CACHE_DYNAMIC_NAME = "dynamic-v7";

var SUPABASE_URL = "https://qdptsftdldecollroxei.supabase.co";
var SUPABASE_KEY = "sb_publishable_92sfUCTfb1GvjhEM81ggng_X2i5lo_H";
var POSTS_URL = SUPABASE_URL + "/rest/v1/posts";

var IMAGE_URL = "https://qdptsftdldecollroxei.supabase.co/storage/v1/object/sign/post-images/QRO.jpeg?token=eyJraWQiOiJhZGFjYzEzYi03NDM3LTQ4ZTUtOWJjMC0zODA1ZTRhY2U3ZDQiLCJhbGciOiJIUzUxMiJ9.eyJ1cmwiOiJwb3N0LWltYWdlcy9RUk8uanBlZyIsInNjb3BlIjoiZG93bmxvYWQiLCJpYXQiOjE3OTM4NDkyOTksImV4cCI6MTgyNTM4NTI5OX0.n0Jsj8uGgZRdYCDJahFPGbCW_ggT0KlkVDykLh1wwN01toq42THwSvF-_0Yr8he-OwWObmfEMBe0Lfv8JY5-Hw";

var STATIC_FILES = [
  "/",
  "/index.html",
  "/src/js/app.js",
  "/src/js/feed.js",
  "/src/js/material.min.js",
  "/src/css/app.css",
  "/src/css/feed.css",
  "/src/images/main-image.jpg",
  "https://fonts.googleapis.com/css?family=Roboto:400,700",
  "https://fonts.googleapis.com/icon?family=Material+Icons",
  "https://cdnjs.cloudflare.com/ajax/libs/material-design-lite/1.3.0/material.indigo-pink.min.css"
];

self.addEventListener("install", function (event) {
  console.log("[Service Worker] Installing Service Worker ...", event);

  event.waitUntil(
    caches.open(CACHE_STATIC_NAME).then(function (cache) {
      console.log("[Service Worker] Precaching App Shell");
      return cache.addAll(STATIC_FILES);
    })
  );
});

self.addEventListener("activate", function (event) {
  console.log("[Service Worker] Activating Service Worker ....", event);

  event.waitUntil(
    caches.keys().then(function (keyList) {
      return Promise.all(
        keyList.map(function (key) {
          if (key !== CACHE_STATIC_NAME && key !== CACHE_DYNAMIC_NAME) {
            console.log("[Service Worker] Removing old cache.", key);
            return caches.delete(key);
          }
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isInArray(string, array) {
  var cachePath;

  if (string.indexOf(self.origin) === 0) {
    cachePath = string.substring(self.origin.length);
  } else {
    cachePath = string;
  }

  return array.indexOf(cachePath) > -1;
}

self.addEventListener("fetch", function (event) {

  // Solo interceptar peticiones GET
  if (event.request.method !== "GET") {
    return;
  }

  // Consultas de Supabase
  if (event.request.url.indexOf(POSTS_URL) === 0) {

    event.respondWith(
      fetch(event.request)
        .then(function (res) {

          if (!res.ok) {
            return res;
          }

          var clonedRes = res.clone();

          return clonedRes.json()
            .then(function (data) {

              if (!Array.isArray(data)) {
                return res;
              }

              return clearAllData("posts")
                .then(function () {

                  var savePromises = data.map(function (post) {
                    return writeData("posts", post);
                  });

                  return Promise.all(savePromises);
                })
                .then(function () {
                  console.log("[Service Worker] IndexedDB actualizado");
                  return res;
                });
            })
            .catch(function (err) {
              console.log("[Service Worker] Error guardando publicaciones:", err);
              return res;
            });
        })
        .catch(function (err) {
          console.log("[Service Worker] Error al consultar Supabase:", err);
          return caches.match(event.request).then(function (cachedResponse) {
            if (cachedResponse) {
              return cachedResponse;
            }
            throw err;
          });
        })
    );

  } else if (isInArray(event.request.url, STATIC_FILES)) {

    // Archivos estáticos: cache only
    event.respondWith(
      caches.match(event.request)
    );

  } else {

    // Resto de archivos: cache first, luego red
    event.respondWith(
      caches.match(event.request).then(function (response) {

        if (response) {
          return response;
        }

        return fetch(event.request)
          .then(function (res) {

            if (res.ok) {
              return caches.open(CACHE_DYNAMIC_NAME).then(function (cache) {
                cache.put(event.request, res.clone());
                return res;
              });
            }

            return res;
          })
          .catch(function (err) {

            return caches.open(CACHE_STATIC_NAME)
              .then(function (cache) {

                var acceptHeader = event.request.headers.get("accept") || "";

                if (acceptHeader.includes("text/html")) {
                  return cache.match("/offline.html");
                }

                throw err;
              });
          });
      })
    );
  }
});

// Sincronización en segundo plano
self.addEventListener("sync", function (event) {

  console.log("[Service Worker] Background syncing", event);

  if (event.tag === "sync-new-posts") {

    console.log("[Service Worker] Syncing new Posts");

    event.waitUntil(

      readAllData("sync-posts")
        .then(function (data) {

          var sendPromises = data.map(function (dt) {

            return fetch(POSTS_URL, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                "apikey": SUPABASE_KEY,
                "Authorization": "Bearer " + SUPABASE_KEY,
                "Prefer": "return=minimal"
              },
              body: JSON.stringify({
                title: dt.title,
                location: dt.location,
                image: dt.image || IMAGE_URL
              })
            })
            .then(function (res) {

              if (!res.ok) {
                return res.text().then(function (error) {
                  throw new Error("Error " + res.status + ": " + error);
                });
              }

              console.log("[Service Worker] Publicación enviada:", dt.title);

              return deleteItemFromData("sync-posts", dt.id);
            })
            .catch(function (err) {
              console.log("[Service Worker] Error al enviar publicación:", err);
              throw err;
            });

          });

          return Promise.all(sendPromises);
        })
    );
  }
});
