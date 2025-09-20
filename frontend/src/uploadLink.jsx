import { ApolloLink, Observable } from '@apollo/client';
import { extractFiles } from 'extract-files';
import { print } from 'graphql';

export const createUploadLink = (options = {}) => {
  return new ApolloLink((operation) => {
    const { headers, credentials, uri } = options;

    return new Observable((observer) => {
      const { clone, files } = extractFiles(operation.variables);

      const formData = new FormData();
      formData.append('operations', JSON.stringify({
        query: print(operation.query),
        variables: clone,
      }));

      const map = {};
      let i = 0;
      files.forEach((paths) => {
        map[i] = paths;
        formData.append(i, paths.file);
        i++;
      });

      formData.append('map', JSON.stringify(map));

      fetch(uri, {
        method: 'POST',
        headers: {
          ...headers,
        },
        credentials,
        body: formData,
      })
        .then((response) => response.json())
        .then((result) => {
          observer.next(result);
          observer.complete();
        })
        .catch((error) => {
          observer.error(error);
        });
    });
  });
};