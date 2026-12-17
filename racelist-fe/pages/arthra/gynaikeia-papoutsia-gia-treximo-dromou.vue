<template>
  <div class="prose-article blog-content max-w-3xl mx-auto px-4 py-8">
    <h1 class="text-3xl text-blue font-bold mb-6 capitalize">
      Βρες τα καλύτερα γυναικεία παπούτσια για τρέξιμο δρόμου
    </h1>

    <p class="mb-6">
      Μετά το σώμα σου, τα παπούτσια είναι ο σημαντικότερος εξοπλισμός που έχεις
      στο τρέξιμο. Τα γυναικεία μοντέλα φτιάχνονται πάνω σε διαφορετικό
      καλούπι: συνήθως πιο στενή φτέρνα, άλλη στήριξη στην καμάρα και άλλη
      γεωμετρία. Ένα παπούτσι που σου ταιριάζει δεν είναι μόνο πιο άνετο. Σε
      προστατεύει από τραυματισμούς και σε βοηθάει να τρέχεις καλύτερα. Είτε
      τρέχεις χρόνια είτε μόλις ξεκίνησες το πρώτο σου couch-to-5K, ένα λάθος
      παπούτσι θα το νιώσεις, ειδικά όταν ανεβαίνουν τα χιλιόμετρα.
    </p>
    <p class="mb-6">
      Οι επιλογές σήμερα είναι πάρα πολλές: από μαλακά παπούτσια για χαλαρά και
      καθημερινά τρεξίματα, μέχρι αγωνιστικά με πλάκα άνθρακα. Γενικά, όσο πιο
      ψηλή η σόλα (high-stack), τόσο περισσότερη απορρόφηση. Η πλάκα άνθρακα
      κάνει το παπούτσι πιο σκληρό και σου δίνει περισσότερη ώθηση σε γρήγορους
      ρυθμούς. Παρακάτω θα βρεις 8 γυναικεία παπούτσια, τα περισσότερα
      αγωνιστικά, και στο τέλος πώς διαλέγω εγώ.
    </p>

    <div class="mb-6 mt-12">
      <h2 class="text-3xl text-blue font-bold mt-6 capitalize">
        {{ shoes.length }} γυναικεία παπούτσια για κάθε δρομέα
      </h2>

      <ShoeRow
        v-for="(row, index) in shoes"
        :key="index"
        :name="row.name"
        :price="row.price"
        :description="row.description"
        :image="row.image"
        :image-left="index % 2 === 0"
        :links="row.links"
        class="my-6"
      />
    </div>

    <section class="mb-6 mt-12">
      <h2 class="text-2xl font-semibold text-blue mb-4 capitalize">
        Ποιο να διαλέξεις;
      </h2>
      <p class="mb-4">
        Στο τέλος η επιλογή είναι δική σου και εξαρτάται από τις ανάγκες και την
        τσέπη σου. Εγώ πάντως διαλέγω κάπως έτσι:
      </p>

      <ol class="list-decimal mb-4 px-6">
        <li>Αυτό που ταιριάζει στο πορτοφόλι σου.</li>
        <li>
          Αυτό που κάθεται καλύτερα στο πόδι σου. Για να το βρεις, πήγαινε σε
          κατάστημα που ειδικεύεται στο τρέξιμο και ζήτα να το δοκιμάσεις σε
          διάδρομο. Συνήθως έχουν διάδρομο και δεν έχουν πρόβλημα.
        </li>
        <li>Αφού το δοκιμάσεις, αποφασίζεις.</li>
      </ol>
      <p class="mb-4">
        Αν ξεκινάς τώρα, πάρε ένα μαλακό παπούτσι με καλή απορρόφηση. Αν έχεις
        γράψει αρκετά χιλιόμετρα και θες κάτι νέο, θα σου πρότεινα δύο ζευγάρια:
        ένα απορροφητικό για τις προπονήσεις και ένα με πλάκα άνθρακα για τους
        αγώνες. Τουλάχιστον αυτό κάνω εγώ.
      </p>
      <p class="mb-4">
        Τα παπούτσια θέλουν αλλαγή κάθε 500-600 χιλιόμετρα, αν και κάποια
        χαλάνε νωρίτερα και κάποια αντέχουν περισσότερο. Εγώ γύρω στα 450
        αρχίζω να ψάχνω το επόμενο ζευγάρι, για δύο λόγους: έχω δύο ζευγάρια να
        εναλλάσσω, και δεν φτάνω στο σημείο να με κουράζει το παλιό.
      </p>
      <p class="mb-4 font-semibold text-center">
        Καλή προπόνηση και καλά χιλιόμετρα!
      </p>
    </section>

    <RelatedArticles :articles="relatedArticles" />
  </div>
</template>

<script setup>
  import ShoeRow from '~/components/ShoeRow.vue';

  const relatedArticles = [
    {
      title: 'Nike running shoes',
      url: '/arthra/nike-running-shoes/',
    },
    {
      title: 'Adidas running shoes',
      url: '/arthra/adidas-running-shoes/',
    },
  ];

  useHead({
    title:
      'Βρες τα καλύτερα γυναικεία παπούτσια για τρέξιμο δρόμου | racelist.gr',
    link: [
      {
        rel: 'canonical',
        href: 'https://racelist.gr/arthra/gynaikeia-papoutsia-gia-treximo-dromou/',
      },
    ],
    meta: [
      {
        name: 'description',
        content:
          '8 γυναικεία παπούτσια για τρέξιμο δρόμου από Nike, adidas, Saucony, ASICS και άλλες μάρκες, και πώς να διαλέξεις αυτό που σου ταιριάζει.',
      },
      {
        property: 'og:title',
        content:
          'Βρες τα καλύτερα γυναικεία παπούτσια για τρέξιμο δρόμου | racelist.gr',
      },
      {
        property: 'og:description',
        content:
          '8 γυναικεία παπούτσια για τρέξιμο δρόμου από Nike, adidas, Saucony, ASICS και άλλες μάρκες, και πώς να διαλέξεις αυτό που σου ταιριάζει.',
      },
      {
        property: 'og:image',
        content: 'https://racelist.gr/racelist-banner.jpg',
      },
      { property: 'og:type', content: 'article' },
      {
        property: 'og:url',
        content:
          'https://racelist.gr/arthra/gynaikeia-papoutsia-gia-treximo-dromou/',
      },
      { name: 'twitter:card', content: 'summary_large_image' },
      {
        name: 'twitter:title',
        content:
          'Βρες τα καλύτερα γυναικεία παπούτσια για τρέξιμο δρόμου | racelist.gr',
      },
      {
        name: 'twitter:description',
        content:
          '8 γυναικεία παπούτσια για τρέξιμο δρόμου από Nike, adidas, Saucony, ASICS και άλλες μάρκες, και πώς να διαλέξεις αυτό που σου ταιριάζει.',
      },
      {
        name: 'twitter:image',
        content: 'https://racelist.gr/racelist-banner.jpg',
      },
      {
        name: 'keywords',
        content:
          'γυναικεία παπούτσια για τρέξιμο, γυναικεία παπούτσια δρόμου, παπούτσια γυναικών δρομέων, women running shoes, carbon παπούτσια, παπούτσια με απορρόφηση κραδασμών, τα καλύτερα γυναικεία παπούτσια για τρέξιμο, review γυναικείων παπουτσιών τρεξίματος, Brooks running shoes women, Saucony running women, ASICS running shoes women, HOKA running shoes women, Adidas running shoes women, Nike women running, Altra παπούτσια τρεξίματος γυναικεία, Mizuno running shoes women, παπούτσια για αγώνες γυναικεία, παπούτσια για προπόνηση γυναικεία, παπούτσια για ημιμαραθώνιο γυναικεία, παπούτσια για αρχάριες δρομείς',
      },
    ],
  });

  useJsonld([
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": "Βρες τα καλύτερα γυναικεία παπούτσια για τρέξιμο δρόμου",
      "description": "8 γυναικεία παπούτσια για τρέξιμο δρόμου από Nike, adidas, Saucony, ASICS και άλλες μάρκες, και πώς να διαλέξεις αυτό που σου ταιριάζει.",
      "image": "https://racelist.gr/racelist-banner.jpg",
      "url": "https://racelist.gr/arthra/gynaikeia-papoutsia-gia-treximo-dromou/",
      "author": {
        "@type": "Organization",
        "name": "racelist.gr",
        "url": "https://racelist.gr"
      },
      "publisher": {
        "@type": "Organization",
        "name": "racelist.gr",
        "url": "https://racelist.gr"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Αρχική",
          "item": "https://racelist.gr/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Άρθρα",
          "item": "https://racelist.gr/arthra/"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": "Βρες τα καλύτερα γυναικεία παπούτσια για τρέξιμο δρόμου",
          "item": "https://racelist.gr/arthra/gynaikeia-papoutsia-gia-treximo-dromou/"
        }
      ]
    },
  ]);


  const shoes = [
    {
      name: 'Nike Alphafly 3',
      price: '~320€',
      description: `Φτιαγμένο για μαραθώνιο σε γρήγορο ρυθμό. Έχει δύο μονάδες Air Zoom μπροστά, πλάκα άνθρακα σε όλο το μήκος και αφρό ZoomX που κρατάει τα πόδια σου φρέσκα μέχρι το τελευταίο χιλιόμετρο. Είναι το πιο ελαφρύ Alphafly μέχρι σήμερα.`,
      image: [
        '/images/nike/nike-alphafly-wm.jpeg',
        '/images/nike/nike-alphafly-wm-1.jpeg',
      ],
      links: [
        {
          label: 'Nike Greece',
          url: 'https://www.nike.com/gr/t/%CE%B1%CE%BD%CE%B4%CF%81%CE%B9%CE%BA%CE%B1-%CF%80%CE%B1%CF%80%CE%BF%CF%85%CF%84%CF%83%CE%B9%CE%B1-%CE%B1%CE%B3%CF%89%CE%BD%CF%89%CE%BD-%CE%B4%CF%81%CE%BF%CE%BC%CE%BF%CF%85-alphafly-3-o19yH5bO/FD8311-600',
        },
      ],
      weight: '174 γρ.',
      offset: '8 mm',
    },
    {
      name: 'Puma Fast-r',
      price: '~130€',
      description: `Το αγωνιστικό της Puma, με αφρό Nitro Elite που δίνει γρήγορη απόκριση χωρίς να βαραίνει το παπούτσι. Η εξωτερική σόλα από καουτσούκ πιάνει καλά στην άσφαλτο και αντέχει.`,
      image: [
        '/images/puma/puma-fastr-wm.jpeg',
        '/images/puma/puma-fastr-wm-1.jpeg',
        '/images/puma/puma-fastr-wm-2.jpeg',
      ],
      links: [
        {
          label: 'Puma Greece',
          url: 'https://eu.puma.com/gr/en/sports/running/fast-r',
        },
      ],
      offset: '8 mm',
    },
    {
      name: 'Adidas by Stella McCartney Prime x 2.0 STRUNG',
      price: '~180€',
      description: `Το Prime X 2.0 STRUNG σε έκδοση σχεδιασμένη με τη Stella McCartney. Το επάνω μέρος, από ανακυκλωμένα υλικά, εφαρμόζει σαν κάλτσα. Η σόλα Adizero Prime είναι ελαφριά και δίνει δυνατή ώθηση. Για γρήγορα τρεξίματα.`,
      image: [
        '/images/adidas/adidas-stella-mccartney-prime-x-wm.jpeg',
        '/images/adidas/adidas-stella-mccartney-prime-x-wm-1.jpeg',
        '/images/adidas/adidas-stella-mccartney-prime-x-wm-2.jpeg',
      ],
      links: [
        {
          label: 'Adidas Greece',
          url: 'https://www.adidas.gr/adidas-by-stella-mccartney-prime-x-2.0-strung-shoes/JS0260.html',
        },
      ],
    },
    {
      name: 'Saucony Endorphin Pro 4',
      price: '~280€',
      description: `Νιώθεις τη γρήγορη απόκριση από το πρώτο βήμα, αλλά το πάτημα μένει ομαλό. Η ενδιάμεση σόλα συνδυάζει δύο αφρούς, PWRRUN HG και PWRRUN PB, πάνω σε πλάκα άνθρακα σε όλο το μήκος. Η γεωμετρία Speedroll σε βοηθάει να κυλάς προς τα μπροστά. Είναι vegan και έχει ανακυκλωμένα υλικά.`,
      image: [
        '/images/saucony/saucony-endorphin-pro-4-wm-1.jpeg',
        '/images/saucony/saucony-endorphin-pro-4-wm.jpeg',
        '/images/saucony/saucony-endorphin-pro-4-wm-2.jpeg',
      ],
      links: [
        {
          label: 'Saucony Greece',
          url: 'https://saucony.veto.gr/women/shoes/running/saucony-endorphin-pro-4-womens-shoes-s10939-340/',
        },
      ],
      weight: '212 γρ.',
      offset: '8 mm',
    },
    {
      name: 'CEP Omnispeed Bowtech Shoes women',
      price: '~120€',
      description: `Παπούτσι για καθημερινές προπονήσεις, με έμφαση στην άνεση. Το επάνω μέρος από monomesh αναπνέει και κρατάει το πόδι δροσερό, η σόλα από αφρό EVA απορροφά τους κραδασμούς και η εξωτερική σόλα από καουτσούκ αντέχει στα χιλιόμετρα.`,
      image: [
        '/images/cep/cep-running-shoes-wm.jpeg',
        '/images/cep/cep-running-shoes-wm-3.jpeg',
        '/images/cep/cep-running-shoes-wm-2.jpeg',
        '/images/cep/cep-running-shoes-wm-1.jpeg',
      ],
      links: [
        {
          label: 'CEP',
          url: 'https://www.cepsports.com/en/cep-omnispeed-bowtech-shoes-women.html',
        },
      ],
      offset: '7 mm',
    },
    {
      name: 'ASICS Superblast 2 (Women)',
      price: '~220€',
      description: `Από τα πιο ευέλικτα παπούτσια της ASICS με πολύ αφρό: πιο ζωντανό από τα υπόλοιπα της σειράς. Η σόλα συνδυάζει FF BLAST PLUS ECO με FF TURBO PLUS, τον ίδιο αφρό που έχουν τα αγωνιστικά METASPEED. Παρά το ύψος του, είναι ελαφρύ.`,
      image: [
        '/images/asics/asics-superblast-2-women-2.jpeg',
        '/images/asics/asics-superblast-2-women.jpeg',
      ],
      links: [
        {
          label: 'ASICS Greece',
          url: 'https://www.asics.com/gb/en-gb/superblast-2/p/1013A142-401.html',
        },
      ],
      weight: '249 γρ.',
      offset: '8 mm',
    },
    {
      name: 'Adidas Adizero Adios Pro 3',
      price: '~280€',
      description: `Αγωνιστικό για μεγάλες αποστάσεις, φτιαγμένο για προσωπικά ρεκόρ. Δύο στρώματα αφρού Lightstrike Pro απορροφούν τους κραδασμούς, και οι ράβδοι Energyrods 2.0 δίνουν ώθηση και σταθερότητα. Σύμφωνα με την adidas, το 60% των νικητών στα World Marathon Majors του 2021 φορούσαν τον προκάτοχό του, το Adios Pro 2.`,
      image: [
        '/images/adidas/adidas-adizero-adios-pro-3-wm-1.jpeg',
        '/images/adidas/adidas-adizero-adios-pro-3-wm-2.jpeg',
        '/images/adidas/adidas-adizero-adios-pro-3-wm.jpeg',
      ],
      links: [
        {
          label: 'Adidas Greece',
          url: 'https://www.adidas.gr/adizero-adios-pro-3-shoes/ID3612.html',
        },
      ],
      weight: '230 γρ.',
      offset: '6.5 mm',
    },
    {
      name: 'Altra Vanish Carbon 2',
      price: '~250€',
      description: `Αγωνιστικό με πολύ αφρό και πλάκα άνθρακα, αλλά με 0mm drop, κάτι σπάνιο σε αυτή την κατηγορία. Η σόλα είναι 3mm ψηλότερη από πριν, με αφρό Altra EGO PRO για περισσότερη προστασία. Το καλούπι Slim FootShape εφαρμόζει πιο σφιχτά από τα συνηθισμένα Altra.`,
      image: [
        '/images/altra/altra-vanish-carbon-2-wm-1.jpeg',
        '/images/altra/altra-vanish-carbon-2-wm-2.jpeg',
        '/images/altra/altra-vanish-carbon-2-wm.jpeg',
      ],
      links: [
        {
          label: 'Altra',
          url: 'https://www.altrarunning.eu/eu/vanish-carbon-2-woman-al0a85pd161.html',
        },
      ],
      offset: '0 mm',
    },
  ];
</script>
