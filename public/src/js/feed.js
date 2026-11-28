var shareImageButton = document.querySelector("#share-image-button");
var createPostArea = document.querySelector("#create-post");
var closeCreatePostModalButton = document.querySelector("#close-create-post-modal-btn");
var sharedMomentsArea = document.querySelector("#shared-moments");
var form = document.querySelector("form");
var titleInput = document.querySelector("#title");
var locationInput = document.querySelector("#location");

sharedMomentsArea.style.display = "flex";
sharedMomentsArea.style.flexDirection = "column";
sharedMomentsArea.style.alignItems = "center";

function openCreatePostModal() {

  // createPostArea.style.display = "block";
  createPostArea.style.transform = "translateY(0)";

  if (typeof deferredPrompt !== "undefined" && deferredPrompt) {
    deferredPrompt.prompt();

    deferredPrompt.userChoice.then(function (choiceResult) {
      console.log(choiceResult.outcome);
      if (choiceResult.outcome === "dismissed") {
        console.log("User cancelled installation");
      } else {
        console.log("User added to home screen");
      }
    });

    deferredPrompt = null;
  }
}

function closeCreatePostModal() {
  // createPostArea.style.display = "none";
  createPostArea.style.transform = "translateY(100vh)";
}

shareImageButton.addEventListener("click", openCreatePostModal);

closeCreatePostModalButton.addEventListener("click", closeCreatePostModal);

function clearCards() {
  while (sharedMomentsArea.hasChildNodes()) {
    sharedMomentsArea.removeChild(sharedMomentsArea.lastChild);
  }
}

function createCard(post) {
  // Acepta image_url (nombre en Supabase) o image (por si lo guardaste así)
  var imageUrl = post.image_url || post.image || "";

  var cardWrapper = document.createElement("div");
  cardWrapper.className = "shared-moment-card mdl-card mdl-shadow--2dp";
  cardWrapper.style.margin = "15px 0";
  cardWrapper.style.width = "90%";
  cardWrapper.style.maxWidth = "450px";

  var cardTitle = document.createElement("div");
  cardTitle.className = "mdl-card__title";
  if (imageUrl) {
    cardTitle.style.backgroundImage = 'url("' + imageUrl.replace(/"/g, "%22") + '")';
  }
  cardTitle.style.backgroundSize = "cover";
  cardTitle.style.backgroundPosition = "center";
  cardTitle.style.backgroundRepeat = "no-repeat";
  cardTitle.style.height = "220px";
  cardWrapper.appendChild(cardTitle);

  var cardTitleTextElement = document.createElement("h2");
  cardTitleTextElement.className = "mdl-card__title-text";
  cardTitleTextElement.textContent = post.title;
  cardTitleTextElement.style.setProperty("color", "white", "important");
  cardTitleTextElement.style.textShadow = "2px 2px 5px rgba(0, 0, 0, 0.9)";
  cardTitle.appendChild(cardTitleTextElement);

  var cardSupportingText = document.createElement("div");
  cardSupportingText.className = "mdl-card__supporting-text";
  cardSupportingText.textContent = post.location;
  cardSupportingText.style.textAlign = "center";
  cardSupportingText.style.width = "100%";
  cardWrapper.appendChild(cardSupportingText);

  componentHandler.upgradeElement(cardWrapper);
  sharedMomentsArea.appendChild(cardWrapper);
}

function updateUI(data) {
  clearCards();
  for (var i = 0; i < data.length; i++) {
    createCard(data[i]);
  }
}

/* ---------- Supabase ---------- */

var SUPABASE_URL = "https://qdptsftdldecollroxei.supabase.co";
var SUPABASE_KEY = "sb_publishable_92sfUCTfb1GvjhEM81ggng_X2i5lo_H";
var TABLE_NAME = "posts";

var supabaseUrl = SUPABASE_URL + "/rest/v1/" + TABLE_NAME + "?select=*&order=id.desc";

var networkDataReceived = false;

var fetchOptions = {
  method: "GET",
  cache: "no-store", // nunca usar copia del caché HTTP
  headers: {
    apikey: SUPABASE_KEY,
    Authorization: "Bearer " + SUPABASE_KEY,
    "Content-Type": "application/json"
  }
};

// 1) Red (siempre tiene prioridad)
// CORREGIDO: en función para poder volver a llamarla después de guardar
function fetchPosts() {
  fetch(supabaseUrl, fetchOptions)
    .then(function (res) {
      if (!res.ok) {
        throw new Error("HTTP " + res.status);
      }
      return res.json();
    })
    .then(function (data) {
      networkDataReceived = true;
      console.log("From web", data);
      if (Array.isArray(data)) {
        updateUI(data);
      }
    })
    .catch(function (err) {
      console.error("Error en la petición:", err);
    });
}

fetchPosts();

// 2) IndexedDB (solo si la red aún no respondió, o está offline)
if ("indexedDB" in window) {
  readAllData("posts")
    .then(function (data) {
      if (!networkDataReceived && Array.isArray(data) && data.length > 0) {
        console.log("From IndexedDB", data);
        // IndexedDB no garantiza orden: reordenamos como en la consulta (id desc)
        data.sort(function (a, b) { return b.id - a.id; });
        updateUI(data);
      }
    })
    .catch(function (err) {
      console.error("Error leyendo IndexedDB:", err);
    });
} // CORREGIDO: aquí se cierra el if (antes se cerraba al final con "})};")

function sendData() {
  fetch('https://qdptsftdldecollroxei.supabase.co/rest/v1/posts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',                // CORREGIDO: estaba "Acept"
      'apikey': SUPABASE_KEY,                      // CORREGIDO: faltaba
      'Authorization': 'Bearer ' + SUPABASE_KEY,   // CORREGIDO: faltaba
      'Prefer': 'return=minimal'
    },
    body: JSON.stringify({
      title: titleInput.value,
      location: locationInput.value,
      // CORREGIDO: URL de imagen nueva
      image: 'https://qdptsftdldecollroxei.supabase.co/storage/v1/object/sign/post-images/QRO.jpeg?token=eyJraWQiOiJhZGFjYzEzYi03NDM3LTQ4ZTUtOWJjMC0zODA1ZTRhY2U3ZDQiLCJhbGciOiJIUzUxMiJ9.eyJ1cmwiOiJwb3N0LWltYWdlcy9RUk8uanBlZyIsInNjb3BlIjoiZG93bmxvYWQiLCJpYXQiOjE3OTMzMjUwOTksImV4cCI6MTgyNDg2MTA5OX0.YOFUX7G9B5IDJJDQ1cVVLwhsyRDj9M5sKV8qGjXQszTsqElvt9l8rmGzNqBL-0-oKOGupA2ylkvG5AlbPt8rnw'
    })
  })
  .then(function (res) {
    console.log('Sent data', res);
    if (!res.ok) {
      throw new Error('HTTP ' + res.status);
    }
    fetchPosts(); // CORREGIDO: antes llamaba updateUI() sin datos y truena
  })
  .catch(function (err) {
    console.error('Error al enviar:', err);
  });
}

form.addEventListener('submit', function (event) {
  event.preventDefault();
  if (titleInput.value.trim() === '' || locationInput.value.trim() === '') {
    alert('Please enter valid data!');
    return;
  }
  closeCreatePostModal();

  // CORREGIDO: con internet se envía directo; el sync solo se usa offline
  if (navigator.onLine) {
    sendData();
  } else if ('serviceWorker' in navigator && 'SyncManager' in window) {
    navigator.serviceWorker.ready
      .then(function (sw) {
        var post = {
          id: new Date().toISOString(),
          title: titleInput.value,
          location: locationInput.value
        };
        writeData('sync-posts', post)
          .then(function () {
            return sw.sync.register('sync-new-posts');
          })
          .then(function () {
            var snackbarContainer = document.querySelector('#confirmation-toast');
            var data = { message: 'Your Post was saved for syncing!' };
            snackbarContainer.MaterialSnackbar.showSnackbar(data);
          })
          .catch(function (err) {
            console.log(err);
          });
      });
  }
});