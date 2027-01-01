import { Link } from "@/components/layout/Link";
import { TOSS_A_COIN_PATH } from "@/lib/support";

export default function TermsPage() {
  return (
    <div className="prose prose-neutral dark:prose-invert">
      <p>
        <strong>Last Updated:</strong> 2025-01-26
      </p>
      <p>
        Nimble Nexus is an independent product published under the{" "}
        <Link href="https://nimblerpg.com/pages/creators">
          Nimble 3rd Party Creator License
        </Link>{" "}
        and is not affiliated with Nimble Co. Nimble © 2025 Nimble Co.
      </p>
      <p>
        This tool is free to use for anyone who already owns the content, is
        trying the system out, or cannot afford to buy it right now. If you
        enjoy Nimble and are able, please support the game by purchasing the
        official content at{" "}
        <Link href="https://nimblerpg.com">nimbleRPG.com</Link>.
      </p>

      <h2>Reference Images</h2>
      <p>
        Reference images on for <Link href="/rules/movement">Movement</Link> and{" "}
        <Link href="/rules/measuring-spaces">Measuring Spaces</Link> illustrated
        by Josh Park (swingsetpark).
      </p>

      <h2>Paper Forge</h2>
      <p>
        Monster images copyright (c) Paper Forge. All rights reserved. Used with
        permission. Support them on{" "}
        <Link href="https://www.patreon.com/c/paperforge">Patreon</Link>.
      </p>
      <h2>Daniel F. Walthall</h2>
      <p>Some artwork copyright Daniel F. Walthall, used with permission.</p>
      <p>
        The illustrations on the{" "}
        <Link href={TOSS_A_COIN_PATH}>Toss a Coin page</Link> adapt artwork from
        Daniel F. Walthall’s{" "}
        <Link href="https://www.drivethrurpg.com/product/181517">
          Free Fantasy Stock Art
        </Link>
        , available under the{" "}
        <Link href="https://creativecommons.org/licenses/by/4.0/">
          CC BY 4.0 license
        </Link>
        . The illustrations were cropped and converted to two-tone masks.
      </p>
      <h2>Game Icons</h2>
      <p>
        Icons from https://game-icons.net licensed under CC 3.0 and/or CC0 by
        author as at
        https://github.com/game-icons/icons/blob/master/license.txt.
      </p>
      <h2>Lucide Icons</h2>
      <p>
        Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2023 as
        part of Feather (MIT). All other copyright (c) for Lucide are held by
        Lucide Contributors 2025.
      </p>
      <p>
        Permission to use, copy, modify, and/or distribute this software for any
        purpose with or without fee is hereby granted, provided that the above
        copyright notice and this permission notice appear in all copies.
      </p>
      <p>
        THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
        WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
        MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
        ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
        WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
        ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
        OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
      </p>
      <hr />
      <p>Copyright (c) 2013-2023 Cole Bemis</p>
      <p>
        Permission is hereby granted, free of charge, to any person obtaining a
        copy of this software and associated documentation files (the
        "Software"), to deal in the Software without restriction, including
        without limitation the rights to use, copy, modify, merge, publish,
        distribute, sublicense, and/or sell copies of the Software, and to
        permit persons to whom the Software is furnished to do so, subject to
        the following conditions:
      </p>
      <p>
        The above copyright notice and this permission notice shall be included
        in all copies or substantial portions of the Software.
      </p>
      <p>
        THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
        OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
        MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
        IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
        CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
        TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
        SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
      </p>
      <h2>System Reference Document v5.2</h2>
      <p>
        This work includes material from the System Reference Document 5.2.1
        ("SRD 5.2.1") by Wizards of the Coast LLC, available at
        https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the
        Creative Commons Attribution 4.0 International License, available at
        https://creativecommons.org/licenses/by/4.0/legalcode.
      </p>
    </div>
  );
}
