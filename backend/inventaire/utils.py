# myapp/utils.py

def place_files_in_operations(operations, files_map, files):
    """Process the uploaded files and associate them with the GraphQL operations."""
    for key, file_list in files_map.items():
        for index in file_list:
            operations[key]['variables'][index]['file'] = files[index]
    return operations